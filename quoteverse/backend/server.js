const express = require('express');
const cors = require('cors');
const { Pinecone } = require('@pinecone-database/pinecone');
const Groq = require('groq-sdk');

const app = express();
app.use(cors());
app.use(express.json());

const PINECONE_API_KEY = process.env.PINECONE_API_KEY || 'YOUR_PINECONE_API_KEY';
const GROQ_API_KEY = process.env.GROQ_API_KEY || 'YOUR_GROQ_API_KEY';

const pc = new Pinecone({ apiKey: PINECONE_API_KEY });
const groq = new Groq({ apiKey: GROQ_API_KEY });

const INDEX_NAME = 'quoteverse-index';
const DIMENSION = 10;

// Helper to initialize index
async function initPinecone() {
  try {
    const indexes = await pc.listIndexes();
    const exists = indexes.indexes?.some(i => i.name === INDEX_NAME);
    
    if (!exists) {
      console.log(`Creating index ${INDEX_NAME}...`);
      await pc.createIndex({
        name: INDEX_NAME,
        dimension: DIMENSION,
        metric: 'cosine',
        spec: { serverless: { cloud: 'aws', region: 'us-east-1' } }
      });
      console.log(`Index created.`);
    } else {
      console.log(`Index ${INDEX_NAME} exists.`);
    }
  } catch (error) {
    console.error("Error initializing Pinecone:", error);
  }
}

// Dummy vector generator
const generateDummyVector = () => Array(DIMENSION).fill(0).map(() => Math.random());

// Routes
app.post('/api/quotes', async (req, res) => {
  try {
    const { id, text, author, bg, align, color, spacing, shadow, watermark, likes, username, fontFamily, isChallengeEntry, challengeDate } = req.body;
    const index = pc.index(INDEX_NAME);

    // One per day check for daily challenge
    if (isChallengeEntry) {
      const existingEntry = await index.query({
        topK: 1,
        vector: generateDummyVector(),
        filter: { type: 'quote', username: username, isChallengeEntry: true, challengeDate: challengeDate }
      });
      if (existingEntry.matches && existingEntry.matches.length > 0) {
        return res.status(400).json({ error: 'You have already submitted a quote for today’s challenge!' });
      }
    }
    
    await index.upsert({
      records: [{
        id: id || Date.now().toString(),
        values: generateDummyVector(),
        metadata: {
          text: text || "", 
          author: author || "Anonymous", 
          bg: bg || "", 
          align: align || "center", 
          color: color || "#fff", 
          spacing: spacing || 0, 
          shadow: Boolean(shadow), 
          watermark: Boolean(watermark), 
          likes: likes || 0, 
          username: username || 'Anonymous',
          fontFamily: fontFamily || 'Poppins',
          type: 'quote',
          isChallengeEntry: Boolean(isChallengeEntry),
          challengeDate: challengeDate || ''
        }
      }]
    });
    
    // Increment post count for user
    try {
      const userRes = await index.query({
        topK: 1,
        vector: generateDummyVector(),
        includeMetadata: true,
        filter: { type: 'user', username: username }
      });
      if (userRes.matches && userRes.matches.length > 0) {
        const uId = userRes.matches[0].id;
        const uMeta = userRes.matches[0].metadata;
        uMeta.postCount = (uMeta.postCount || 0) + 1;
        await index.upsert({ records: [{ id: uId, values: generateDummyVector(), metadata: uMeta }] });
      }
    } catch(e) { console.error("Failed to increment user post count", e); }

    res.status(200).json({ success: true, message: 'Quote saved to Pinecone!' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to save quote.' });
  }
});

app.get('/api/challenge/current', async (req, res) => {
  try {
    const index = pc.index(INDEX_NAME);
    const results = await index.query({
      topK: 1,
      vector: generateDummyVector(),
      includeMetadata: true,
      filter: { type: 'global-state', stateId: 'challenge-state' }
    });
    
    let state = results.matches && results.matches.length > 0 ? results.matches[0].metadata : null;
    const now = Date.now();
    const dateStr = new Date().toISOString().split('T')[0];
    
    // If no state or it has expired (older than 24 hours)
    if (!state || now > Number(state.expiresAt)) {
      const prompt = `Generate a unique, single-sentence thought-provoking topic or prompt for a daily quote challenge. Example: "Finding light in the darkest of times" or "The courage to start over." Return ONLY the topic text without quotes.`;
      const chatCompletion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'llama-3.1-8b-instant',
      });
      const topic = chatCompletion.choices[0].message.content.replace(/"/g, '').trim();
      const expiresAt = now + (24 * 60 * 60 * 1000); // 24 hours from now
      
      state = { type: 'global-state', stateId: 'challenge-state', topic, expiresAt, dateStr };
      
      await index.upsert({
        records: [{ id: 'global-challenge-state', values: generateDummyVector(), metadata: state }]
      });
    }
    
    res.status(200).json(state);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch challenge' });
  }
});

app.post('/api/challenge/resolve', async (req, res) => {
  try {
    const { dateStr } = req.body; // e.g. "2026-06-13"
    if (!dateStr) return res.status(400).json({ error: 'Missing dateStr' });
    
    const index = pc.index(INDEX_NAME);
    
    // 1. Fetch all challenge entries for the given date
    const results = await index.query({
      topK: 1000,
      vector: generateDummyVector(),
      includeMetadata: true,
      filter: { type: 'quote', isChallengeEntry: true, challengeDate: dateStr }
    });
    
    if (!results.matches || results.matches.length === 0) {
      return res.status(200).json({ message: 'No entries found for ' + dateStr });
    }
    
    // 2. Sort by likes
    const quotes = results.matches.map(m => m.metadata);
    quotes.sort((a,b) => (b.likes || 0) - (a.likes || 0));
    
    // 3. Take Top 3
    const top3 = quotes.slice(0, 3);
    const xpRewards = [500, 300, 100];
    
    // 4. Reward users
    for (let i = 0; i < top3.length; i++) {
      const winner = top3[i];
      const xpToGive = xpRewards[i];
      
      const userRes = await index.query({
        topK: 1,
        vector: generateDummyVector(),
        includeMetadata: true,
        filter: { type: 'user', username: winner.username }
      });
      
      if (userRes.matches && userRes.matches.length > 0) {
        const uId = userRes.matches[0].id;
        const uMeta = userRes.matches[0].metadata;
        uMeta.xp = (uMeta.xp || 0) + xpToGive;
        
        await index.upsert({ records: [{ id: uId, values: generateDummyVector(), metadata: uMeta }] });
      }
    }
    
    res.status(200).json({ success: true, winners: top3.map(q => q.username) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to resolve challenge.' });
  }
});

app.get('/api/quotes', async (req, res) => {
  try {
    const index = pc.index(INDEX_NAME);
    const results = await index.query({
      topK: 100,
      vector: generateDummyVector(),
      includeMetadata: true,
      filter: { type: { "$ne": "user" } }
    });
    
    const quotes = results.matches.map(match => ({
      id: match.id,
      ...match.metadata
    }));
    
    res.status(200).json(quotes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch quotes.' });
  }
});

app.delete('/api/quotes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const index = pc.index(INDEX_NAME);
    
    await index.deleteOne(id);
    res.status(200).json({ success: true, message: 'Quote deleted' });
  } catch (error) {
    console.error("Delete error:", error);
    res.status(500).json({ error: 'Failed to delete quote.' });
  }
});

app.post('/api/generate', async (req, res) => {
  try {
    const { topic, mood } = req.body;
    const prompt = `Write a short, inspiring quote about ${topic}. The mood should be ${mood || 'inspirational'}. 
Respond ONLY with a valid JSON object matching this exact structure:
{
  "quote": "The generated quote text here",
  "imageKeywords": ["visual keyword 1", "visual keyword 2"]
}
Make sure the imageKeywords are highly visual and match the quote's mood (e.g. "dark mountain mist" or "sunny beach aesthetic"). Do NOT include any markdown formatting or extra text.`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      response_format: { type: "json_object" }
    });
    
    const result = JSON.parse(chatCompletion.choices[0].message.content);
    res.status(200).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate quote.' });
  }
});

app.post('/api/quotes/bulk-generate', async (req, res) => {
  try {
    const { topic } = req.body;
    if (!topic) return res.status(400).json({ error: 'Topic is required.' });

    const prompt = `Generate a JSON array of exactly 30 short, powerful, and highly unique quotes related to the topic: "${topic}".
Respond ONLY with a valid JSON object matching this exact structure:
{
  "quotes": [
    { "text": "Quote 1 text", "author": "Author 1 name or Anonymous" },
    { "text": "Quote 2 text", "author": "Author 2 name" }
  ]
}
Make the quotes varied in length and perspective. Do NOT include any markdown formatting.`;

    const chatCompletion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.1-8b-instant',
      response_format: { type: "json_object" }
    });
    
    const result = JSON.parse(chatCompletion.choices[0].message.content);
    const generatedQuotes = result.quotes;
    
    if (!Array.isArray(generatedQuotes)) {
      return res.status(500).json({ error: 'Invalid generation format' });
    }

    const index = pc.index(INDEX_NAME);
    const bgGradients = [
      'linear-gradient(135deg, #FF6B6B, #556270)',
      'linear-gradient(135deg, #36D1DC, #5B86E5)',
      'linear-gradient(135deg, #1A2980, #26D0CE)',
      'linear-gradient(135deg, #FF0099, #493240)',
      'linear-gradient(135deg, #8A2387, #E94057, #F27121)',
      'linear-gradient(135deg, #11998e, #38ef7d)'
    ];

    const newRecords = generatedQuotes.map((q, i) => {
      const bg = bgGradients[Math.floor(Math.random() * bgGradients.length)];
      return {
        id: `bulk_${Date.now()}_${i}`,
        values: generateDummyVector(),
        metadata: {
          text: q.text || "", 
          author: q.author || "Anonymous", 
          bg: bg, 
          align: "center", 
          color: "#fff", 
          spacing: 0, 
          shadow: true, 
          watermark: false, 
          likes: Math.floor(Math.random() * 50), 
          username: 'AI_Scribe',
          fontFamily: 'Poppins',
          type: 'quote',
          isChallengeEntry: false,
          challengeDate: '',
          topic: topic.toLowerCase()
        }
      };
    });

    // We might need to split into batches if Pinecone complains, but 30 is usually small enough for one request
    await index.upsert({ records: newRecords });
    
    const returnedQuotes = newRecords.map(r => ({ id: r.id, ...r.metadata }));
    
    res.status(200).json(returnedQuotes);
  } catch (error) {
    console.error("Bulk generation error:", error);
    res.status(500).json({ error: 'Failed to bulk generate quotes.' });
  }
});

// Authentication Routes
app.post('/api/register', async (req, res) => {
  try {
    const { email, username, password } = req.body;
    if (!email || !username || !password) return res.status(400).json({ error: 'Missing fields' });

    const index = pc.index(INDEX_NAME);
    
    // Check if email already exists
    const existing = await index.query({
      topK: 1,
      vector: generateDummyVector(),
      filter: { type: "user", email: email }
    });
    
    if (existing.matches && existing.matches.length > 0) {
      return res.status(400).json({ error: 'Email already registered.' });
    }

    const userId = `user_${Date.now()}`;
    await index.upsert({
      records: [{
        id: userId,
        values: generateDummyVector(),
        metadata: { type: 'user', email, username, password, xp: 0, postCount: 0 } // Storing plain text for MVP simulation
      }]
    });

    res.status(200).json({ success: true, user: { id: userId, email, username } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to register user.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const index = pc.index(INDEX_NAME);
    
    const results = await index.query({
      topK: 1,
      vector: generateDummyVector(),
      includeMetadata: true,
      filter: { type: "user", email: email }
    });

    if (!results.matches || results.matches.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const userRecord = results.matches[0].metadata;
    
    if (userRecord.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    res.status(200).json({ success: true, user: { id: results.matches[0].id, email: userRecord.email, username: userRecord.username } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to login.' });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  try {
    const index = pc.index(INDEX_NAME);
    const results = await index.query({
      topK: 100,
      vector: generateDummyVector(),
      includeMetadata: true,
      filter: { type: 'user' }
    });
    
    const users = results.matches.map(m => m.metadata);
    // Sort by XP, then postCount
    users.sort((a,b) => {
      if ((b.xp || 0) !== (a.xp || 0)) return (b.xp || 0) - (a.xp || 0);
      return (b.postCount || 0) - (a.postCount || 0);
    });
    
    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch leaderboard.' });
  }
});

app.listen(3000, async () => {
  console.log('Backend running on port 3000');
  await initPinecone();
});
