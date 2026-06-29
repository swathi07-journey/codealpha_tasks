import React, { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import Button from './Button';
import { Camera, X, Loader2 } from 'lucide-react';
import './CameraCapture.css';

const CameraCapture = ({ onCapture, onCancel, isProcessing }) => {
  const webcamRef = useRef(null);
  const [imgSrc, setImgSrc] = useState(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot();
    setImgSrc(imageSrc);
  }, [webcamRef]);

  const retake = () => {
    setImgSrc(null);
  };

  const handleConfirm = () => {
    if (imgSrc) {
      onCapture(imgSrc);
    }
  };

  return (
    <div className="camera-overlay">
      <div className="camera-container glass-card">
        <button className="close-cam-btn" onClick={onCancel} disabled={isProcessing}>
          <X size={24} />
        </button>
        
        <h3 className="camera-title">Take Your Profile Photo</h3>
        <p className="camera-subtitle">We'll use this to generate your 3D AI Avatar</p>

        <div className="webcam-box">
          {imgSrc ? (
            <img src={imgSrc} alt="captured" className="captured-img" />
          ) : (
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              videoConstraints={{ width: 400, height: 400, facingMode: "user" }}
              className="webcam-video"
            />
          )}
        </div>

        <div className="camera-actions">
          {imgSrc ? (
            <>
              <Button variant="outline" onClick={retake} disabled={isProcessing}>
                Retake
              </Button>
              <Button variant="primary" onClick={handleConfirm} disabled={isProcessing}>
                {isProcessing ? (
                  <><Loader2 size={18} className="spin" /> Generating AI Avatar...</>
                ) : (
                  'Use this Photo'
                )}
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={capture}>
              <Camera size={18} /> Capture Photo
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
