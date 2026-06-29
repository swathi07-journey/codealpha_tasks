import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, SafeAreaView, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator, ImageBackground, Animated, Modal, Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { getDB } from '@/database/db';
import { calculateTDEEAndMacros, adjustDailyCalories, MacroTargets, computeWeeklyEMA } from '@/utils/dietEngine';

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY || '';

const C = {
  bg: '#F5F5F0', card: '#FFFFFF', primary: '#D4FF00',
  text: '#1A1A1A', textSec: '#7A7A7A', border: '#F0F0F0',
};

interface FoodLog { id: number; name: string; calories: number; protein: number; carbs: number; fat: number; date: string; }

const MacroBar = ({ label, consumed, target, color }: { label: string, consumed: number, target: number, color: string }) => {
  const pct = target > 0 ? Math.min(consumed / target, 1) * 100 : 0;
  return (
    <View style={macroStyles.row}>
      <View style={macroStyles.info}>
        <Text style={macroStyles.label}>{label}</Text>
        <Text style={macroStyles.val}>{consumed} / {target}g</Text>
      </View>
      <View style={macroStyles.track}>
        <View style={[macroStyles.fill, { backgroundColor: color, width: `${pct}%` }]} />
      </View>
    </View>
  );
};

const macroStyles = StyleSheet.create({
  row: { marginBottom: 12 },
  info: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  label: { fontSize: 13, fontWeight: '700', color: C.text },
  val: { fontSize: 12, fontWeight: '600', color: C.textSec },
  track: { height: 8, backgroundColor: '#F0F0F0', borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});

export default function NutritionScreen() {
  const [profileData, setProfileData] = useState<any>(null);
  const [targets, setTargets] = useState<MacroTargets>({ calories: 2000, protein: 120, carbs: 200, fat: 60 });
  const [consumed, setConsumed] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  
  const [foodQuery, setFoodQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [activeTab, setActiveTab] = useState<'tracker' | 'plan'>('tracker');
  const [dietPlan, setDietPlan] = useState<any[] | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  // Weekly check-in modal
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  
  const headerAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(useCallback(() => {
    loadProfileAndLogs();
    Animated.timing(headerAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []));

  const loadProfileAndLogs = async () => {
    try {
      const { getUserProfile, getCurrentUserSession } = await import('@/database/pinecone');
      const email = await getCurrentUserSession();
      if (email) {
        const profile = await getUserProfile(email);
        setProfileData(profile);
        
        // Stage 1: Calculate Targets
        const engineTargets = calculateTDEEAndMacros({
          age: profile.age || 30,
          sex: (profile.sex as any) || 'male',
          weight: profile.weight || 70,
          height: profile.height || 170,
          activity: (profile.activity as any) || 'moderate',
          goal: (profile.goal as any) || 'lose_weight',
          goalRate: profile.goal_rate || 0.5
        });
        setTargets(engineTargets);
      }
      
      const db = getDB();
      const today = new Date().toDateString();
      const rows = await db.getAllAsync<FoodLog>(
        'SELECT * FROM food_log WHERE date LIKE ? ORDER BY id DESC', [`%${today}%`]
      );
      setLogs(rows);
      
      const totals = rows.reduce((s, r) => ({
        calories: s.calories + r.calories,
        protein: s.protein + (r.protein || 0),
        carbs: s.carbs + (r.carbs || 0),
        fat: s.fat + (r.fat || 0)
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      setConsumed(totals);
      Animated.timing(progressAnim, { 
        toValue: targets.calories > 0 ? Math.min(totals.calories / targets.calories, 1) : 0, 
        duration: 800, 
        useNativeDriver: false 
      }).start();

    } catch (e) {
      console.error(e);
    }
  };

  const handleSmartLog = async () => {
    if (!foodQuery.trim()) return;
    setIsAnalyzing(true);
    try {
      const prompt = `Estimate nutrition for: "${foodQuery}". Respond ONLY with JSON format exactly like this: {"name":"...","calories":0,"protein":0,"carbs":0,"fat":0}`;
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1
        })
      });
      const data = await resp.json();
      const content = data.choices[0].message.content;
      const match = content.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        const db = getDB();
        await db.runAsync(
          'INSERT INTO food_log (name, calories, protein, carbs, fat, date) VALUES (?, ?, ?, ?, ?, ?)',
          [parsed.name || foodQuery, parsed.calories || 0, parsed.protein || 0, parsed.carbs || 0, parsed.fat || 0, new Date().toString()]
        );
        setFoodQuery('');
        loadProfileAndLogs();
      }
    } catch (e) {
      Alert.alert('Error', 'Could not analyze food. Try again.');
    } finally { setIsAnalyzing(false); }
  };

  const handleDelete = async (id: number) => {
    try {
      await getDB().runAsync('DELETE FROM food_log WHERE id = ?', [id]);
      loadProfileAndLogs();
    } catch {}
  };

  const handleGeneratePlan = async () => {
    if (!profileData) return;
    setIsGeneratingPlan(true);
    try {
      // Stage 2: Meal Plan constraint optimization via LLM
      const prompt = `Generate a 7-day meal plan. 
      STRICT CONSTRAINTS PER DAY: ${targets.calories} kcal, ${targets.protein}g protein, ${targets.carbs}g carbs, ${targets.fat}g fat.
      Return ONLY a JSON array in this exact format, nothing else: 
      [{"day":1,"meals":[{"type":"Breakfast","meal":"name","calories":300,"protein":20,"carbs":30,"fat":10}]}]`;
      
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'llama-3.1-8b-instant', messages: [{ role: 'user', content: prompt }], temperature: 0.2 })
      });
      const data = await resp.json();
      const content = data.choices[0].message.content;
      const match = content.match(/\[[\s\S]*\]/);
      if (match) setDietPlan(JSON.parse(match[0]));
    } catch { Alert.alert('Error', 'Failed to generate plan.'); }
    finally { setIsGeneratingPlan(false); }
  };

  const handleWeeklyCheckIn = async () => {
      const weightNum = parseFloat(newWeight);
      if (isNaN(weightNum)) {
          Alert.alert('Invalid', 'Please enter a valid weight');
          return;
      }
      
      try {
          const db = getDB();
          await db.runAsync('INSERT INTO weight_log (weight, date) VALUES (?, ?)', [weightNum, new Date().toString()]);
          
          // Stage 4 math
          const weights = await db.getAllAsync<{weight: number, date: string}>('SELECT weight, date FROM weight_log ORDER BY id DESC LIMIT 14');
          if (weights.length >= 2) {
              const ema = computeWeeklyEMA(weights);
              // Calculate actual change (this is highly simplified for the demo)
              const actualChange = weightNum - weights[weights.length-1].weight;
              
              const expectedChange = profileData.goal === 'lose_weight' ? -profileData.goal_rate : (profileData.goal === 'gain_weight' ? profileData.goal_rate : 0);
              
              const newCalorieTarget = adjustDailyCalories(targets.calories, actualChange, expectedChange, 2500, profileData.sex || 'male');
              
              Alert.alert('Targets Adjusted!', `Based on your trend, we've adjusted your daily target to ${newCalorieTarget} kcal to keep you on track.`);
              
              // update targets in state (in reality we'd save the override to DB)
              setTargets(calculateTDEEAndMacros({
                  age: profileData.age, sex: profileData.sex, weight: weightNum, height: profileData.height, 
                  activity: profileData.activity, goal: profileData.goal, goalRate: profileData.goal_rate
              }, newCalorieTarget));
          } else {
              Alert.alert('Logged!', 'Weight logged successfully. Keep logging to activate adaptive targets!');
          }
          
          setShowCheckIn(false);
          setNewWeight('');
      } catch (e) {
          Alert.alert('Error', 'Failed to save check-in');
      }
  };

  const remaining = targets.calories - consumed.calories;

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Hero */}
          <Animated.View style={{ opacity: headerAnim, transform: [{ translateY: headerAnim.interpolate({ inputRange:[0,1], outputRange:[-20,0] }) }] }}>
            <View style={[styles.hero, { overflow: 'hidden', borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }]}>
              <Image
                source={require('../../../assets/images/food.png')}
                style={{ position: 'absolute', top: -40, left: 0, width: '100%', height: 400, resizeMode: 'cover', opacity: 0.9 }}
              />
              <LinearGradient colors={['rgba(0,0,0,0.05)', 'rgba(245,245,240,1)']} style={styles.heroGrad}>
                <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'flex-end'}}>
                    <View>
                        <Text style={styles.heroTitle}>Nutrition AI</Text>
                        <Text style={styles.heroSub}>Adaptive Diet Engine™</Text>
                    </View>
                    <TouchableOpacity style={styles.checkInBtn} onPress={() => setShowCheckIn(true)}>
                        <Ionicons name="scale-outline" size={16} color="#000" />
                        <Text style={styles.checkInText}>Check In</Text>
                    </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>
          </Animated.View>

          {/* Tabs */}
          <View style={styles.tabRow}>
            <TouchableOpacity style={[styles.tab, activeTab === 'tracker' && styles.tabActive]} onPress={() => setActiveTab('tracker')}>
              <Text style={[styles.tabText, activeTab === 'tracker' && styles.tabTextActive]}>Tracker</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, activeTab === 'plan' && styles.tabActive]} onPress={() => setActiveTab('plan')}>
              <Text style={[styles.tabText, activeTab === 'plan' && styles.tabTextActive]}>AI Plan</Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'tracker' ? (
            <>
              {/* Calorie Ring Card */}
              <View style={styles.card}>
                <View style={styles.calsRow}>
                  <View style={styles.calsMain}>
                    <Text style={styles.calsValue}>{consumed.calories}</Text>
                    <Text style={styles.calsLabel}>consumed</Text>
                  </View>
                  <View style={styles.calsCenter}>
                    <Ionicons name="restaurant" size={28} color={C.primary} />
                  </View>
                  <View style={[styles.calsMain, { alignItems: 'flex-end' }]}>
                    <Text style={[styles.calsValue, { color: remaining < 0 ? '#FF6B6B' : '#4ECDC4' }]}>{Math.abs(remaining)}</Text>
                    <Text style={styles.calsLabel}>{remaining >= 0 ? 'remaining' : 'over limit'}</Text>
                  </View>
                </View>
                
                {/* Macros */}
                <View style={{ marginTop: 12 }}>
                    <MacroBar label="Protein" consumed={consumed.protein} target={targets.protein} color="#FF6B6B" />
                    <MacroBar label="Carbs" consumed={consumed.carbs} target={targets.carbs} color="#4D96FF" />
                    <MacroBar label="Fat" consumed={consumed.fat} target={targets.fat} color="#FFB347" />
                </View>
              </View>

              {/* Smart Log Input */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>✨ AI Smart Log</Text>
                <Text style={styles.cardSub}>Describe what you ate and AI calculates macros</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. '2 eggs, toast and orange juice'"
                  placeholderTextColor={C.textSec}
                  value={foodQuery}
                  onChangeText={setFoodQuery}
                  editable={!isAnalyzing}
                  multiline
                />
                <TouchableOpacity
                  style={[styles.logBtn, isAnalyzing && { opacity: 0.6 }]}
                  onPress={handleSmartLog}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? (
                    <ActivityIndicator color="#000" size="small" />
                  ) : (
                    <>
                      <Ionicons name="sparkles" size={18} color="#000" />
                      <Text style={styles.logBtnText}>Analyze & Log</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* Today's Log */}
              <Text style={styles.sectionTitle}>Today's Log</Text>
              {logs.length === 0 ? (
                <View style={styles.empty}>
                  <Text style={{ fontSize: 40 }}>🥗</Text>
                  <Text style={styles.emptyText}>Nothing logged yet today</Text>
                </View>
              ) : (
                logs.map(log => (
                  <View key={log.id} style={styles.logRow}>
                    <View style={styles.logIcon}>
                      <Ionicons name="fast-food" size={20} color={C.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.logName}>{log.name}</Text>
                      <Text style={styles.logCal}>{log.calories} kcal • {log.protein}g P • {log.carbs}g C • {log.fat}g F</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleDelete(log.id)} style={styles.deleteBtn}>
                      <Ionicons name="trash-outline" size={16} color="#FF6B6B" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </>
          ) : (
            <>
              {!dietPlan ? (
                <View style={styles.card}>
                  <View style={styles.planHero}>
                    <Text style={{ fontSize: 56 }}>🤖</Text>
                    <Text style={styles.planTitle}>AI Meal Plan</Text>
                    <Text style={styles.planDesc}>Our LLM engine will generate a full 7-day meal plan perfectly constrained to your macros.</Text>
                    <TouchableOpacity
                      style={[styles.generateBtn, isGeneratingPlan && { opacity: 0.6 }]}
                      onPress={handleGeneratePlan}
                      disabled={isGeneratingPlan}
                    >
                      {isGeneratingPlan ? <ActivityIndicator color="#000" /> : (
                        <>
                          <Ionicons name="sparkles" size={18} color="#000" />
                          <Text style={styles.generateBtnText}>Generate My Plan</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <>
                  <TouchableOpacity style={styles.resetBtn} onPress={() => setDietPlan(null)}>
                    <Ionicons name="refresh" size={16} color={C.textSec} />
                    <Text style={styles.resetBtnText}>Regenerate</Text>
                  </TouchableOpacity>
                  {dietPlan.map((dayPlan: any, i: number) => (
                    <View key={i} style={styles.dayCard}>
                      <Text style={styles.dayTitle}>Day {dayPlan.day}</Text>
                      {dayPlan.meals?.map((meal: any, j: number) => (
                        <View key={j} style={styles.mealRow}>
                          <View style={styles.mealType}>
                            <Text style={styles.mealTypeText}>{meal.type}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.mealName}>{meal.meal}</Text>
                            <Text style={styles.mealCal}>{meal.calories} kcal • {meal.protein}g P • {meal.carbs}g C</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  ))}
                </>
              )}
            </>
          )}
          <View style={{ height: 110 }} />
        </ScrollView>
        
        {/* Weekly Check In Modal */}
        <Modal visible={showCheckIn} animationType="slide" transparent={true}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalCard}>
                    <Text style={styles.modalTitle}>Weekly Check-in</Text>
                    <Text style={styles.modalSub}>Log your weight to adapt your targets.</Text>
                    
                    <TextInput
                        style={styles.modalInput}
                        placeholder="Current weight (kg)"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="decimal-pad"
                        value={newWeight}
                        onChangeText={setNewWeight}
                    />
                    
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#F0F0F0', flex: 1 }]} onPress={() => setShowCheckIn(false)}>
                            <Text style={styles.modalBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.modalBtn, { backgroundColor: C.primary, flex: 1 }]} onPress={handleWeeklyCheckIn}>
                            <Text style={styles.modalBtnText}>Log & Adapt</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
        
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { paddingBottom: 20 },
  hero: { height: 240 },
  heroGrad: { flex: 1, justifyContent: 'flex-end', padding: 24, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  heroTitle: { fontSize: 30, fontWeight: '900', color: C.text, letterSpacing: -0.5 },
  heroSub: { color: C.textSec, fontSize: 14, marginTop: 4 },
  checkInBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  checkInText: { fontSize: 12, fontWeight: '800', color: '#000' },
  tabRow: { flexDirection: 'row', margin: 16, backgroundColor: C.card, borderRadius: 18, padding: 4, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  tab: { flex: 1, paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  tabActive: { backgroundColor: C.primary },
  tabText: { color: C.textSec, fontWeight: '700', fontSize: 14 },
  tabTextActive: { color: '#000' },
  card: { backgroundColor: C.card, borderRadius: 24, padding: 20, marginHorizontal: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 14, elevation: 4 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginBottom: 4 },
  cardSub: { color: C.textSec, fontSize: 13, marginBottom: 14 },
  calsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  calsMain: { alignItems: 'flex-start' },
  calsCenter: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  calsValue: { fontSize: 28, fontWeight: '900', color: C.text },
  calsLabel: { color: C.textSec, fontSize: 12, fontWeight: '600', marginTop: 2 },
  input: {
    backgroundColor: C.bg, borderRadius: 18, padding: 16, fontSize: 15, color: C.text,
    minHeight: 80, textAlignVertical: 'top', marginBottom: 12,
  },
  logBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: C.primary, borderRadius: 18, paddingVertical: 16,
    shadowColor: C.primary, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5,
  },
  logBtnText: { color: '#000', fontWeight: '800', fontSize: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.text, marginHorizontal: 16, marginBottom: 12 },
  logRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: C.card, borderRadius: 18, padding: 14, marginHorizontal: 16, marginBottom: 10,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 8, elevation: 2,
  },
  logIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.primary + '20', justifyContent: 'center', alignItems: 'center' },
  logName: { color: C.text, fontSize: 15, fontWeight: '700' },
  logCal: { color: C.textSec, fontSize: 12, marginTop: 2 },
  deleteBtn: { padding: 8, backgroundColor: '#FFF0F0', borderRadius: 10 },
  empty: { alignItems: 'center', padding: 40, gap: 10 },
  emptyText: { color: C.textSec, fontSize: 14, textAlign: 'center' },
  planHero: { alignItems: 'center', gap: 12, paddingVertical: 20 },
  planTitle: { fontSize: 22, fontWeight: '900', color: C.text },
  planDesc: { color: C.textSec, textAlign: 'center', lineHeight: 22, paddingHorizontal: 20 },
  generateBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.primary, paddingHorizontal: 28, paddingVertical: 16, borderRadius: 20, marginTop: 8 },
  generateBtnText: { color: '#000', fontWeight: '800', fontSize: 16 },
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', marginRight: 16, marginBottom: 12, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: C.card, borderRadius: 12 },
  resetBtnText: { color: C.textSec, fontSize: 13, fontWeight: '600' },
  dayCard: { backgroundColor: C.card, borderRadius: 24, padding: 20, marginHorizontal: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 3 },
  dayTitle: { fontSize: 17, fontWeight: '800', color: C.text, marginBottom: 14 },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  mealType: { backgroundColor: C.primary + '20', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  mealTypeText: { fontSize: 11, fontWeight: '800', color: '#000', textTransform: 'uppercase' },
  mealName: { color: C.text, fontSize: 14, fontWeight: '600' },
  mealCal: { color: C.textSec, fontSize: 12, marginTop: 2 },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#FFF', borderRadius: 32, padding: 24 },
  modalTitle: { fontSize: 22, fontWeight: '900', marginBottom: 4 },
  modalSub: { color: '#7A7A7A', marginBottom: 20 },
  modalInput: { backgroundColor: '#F5F5F0', borderRadius: 16, padding: 16, fontSize: 16, marginBottom: 20 },
  modalBtn: { padding: 16, borderRadius: 16, alignItems: 'center' },
  modalBtnText: { fontSize: 16, fontWeight: '800' }
});
