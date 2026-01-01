import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Pause, Play, Loader2, ListRestart } from 'lucide-react';

// Main App Component for Text-to-Speech (TTS)
const App = () => {
  const [text, setText] = useState('Type or paste some text here to hear it read aloud! For example, "Hello world, how are you today?"');
  const [pitch, setPitch] = useState(1.0);
  const [rate, setRate] = useState(1.0);
  const [voice, setVoice] = useState(null);
  const [voices, setVoices] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const utteranceRef = useRef(null);

  // --- Speech Synthesis Setup ---

  // 1. Load available voices
  const loadVoices = () => {
    const availableVoices = window.speechSynthesis.getVoices();
    setVoices(availableVoices);
    if (availableVoices.length > 0) {
      // Try to select a default English voice, otherwise pick the first one
      const defaultVoice = availableVoices.find(v => v.lang.startsWith('en')) || availableVoices[0];
      setVoice(defaultVoice);
    }
    setIsReady(true);
  };

  useEffect(() => {
    if (window.speechSynthesis) {
      // Load voices immediately if they are already available
      loadVoices();
      // Listen for when voices are loaded asynchronously
      window.speechSynthesis.onvoiceschanged = loadVoices;
    } else {
      console.error("Web Speech API not supported in this browser.");
      setIsReady(true); // Still set ready even if API is missing
    }
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // --- TTS Controls ---

  const speak = () => {
    if (!window.speechSynthesis || !voice || !text) return;

    // Cancel any existing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.pitch = pitch;
    utterance.rate = rate;

    // Event handlers
    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      utteranceRef.current = null;
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event.error);
      setIsSpeaking(false);
      setIsPaused(false);
      utteranceRef.current = null;
    };

    window.speechSynthesis.speak(utterance);
    utteranceRef.current = utterance;
  };

  const pauseSpeech = () => {
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const resumeSpeech = () => {
    if (window.speechSynthesis && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  };

  const stopSpeech = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setIsPaused(false);
      utteranceRef.current = null;
    }
  };

  const handleVoiceChange = (e) => {
    const selectedVoice = voices.find(v => v.name === e.target.value);
    setVoice(selectedVoice);
  };

  const handleTextChange = (e) => {
    // If text changes while speaking, stop the current speech
    if (isSpeaking || isPaused) {
      stopSpeech();
    }
    setText(e.target.value);
  };

  // --- UI Components ---

  const ControlButton = ({ onClick, icon: Icon, label, disabled = false, className = "" }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        p-4 m-1 sm:m-2 rounded-full shadow-lg transition duration-200 ease-in-out
        flex items-center justify-center text-white font-bold
        ${disabled ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 transform hover:scale-105'}
        ${className}
      `}
      aria-label={label}
      title={label}
    >
      <Icon size={28} />
    </button>
  );

  const SettingsSlider = ({ label, value, min, max, step, onChange, displayValue }) => (
    <div className="flex flex-col space-y-2">
      <label className="text-sm font-medium text-gray-700 flex justify-between">
        <span>{label}</span>
        <span className="text-indigo-600 font-mono">{displayValue}</span>
      </label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer range-lg transition duration-200 ease-in-out accent-indigo-600"
      />
    </div>
  );

  if (!isReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
        <p className="ml-4 text-lg text-gray-600">Loading Text-to-Speech engine...</p>
      </div>
    );
  }

  if (!window.speechSynthesis) {
     return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
        <div className="max-w-xl w-full bg-white p-8 rounded-xl shadow-2xl border-t-4 border-red-500">
            <h1 className="text-3xl font-extrabold text-red-600 mb-4 flex items-center">
                <Volume2 className="mr-3" size={32} />
                TTS Unavailable
            </h1>
            <p className="text-lg text-gray-700">
                It looks like the **Web Speech API** is not supported or is disabled in your current browser. This application relies on this API to convert text to speech.
            </p>
            <p className="mt-4 text-sm text-gray-500">
                Please try using a modern browser like Chrome, Firefox, or Edge.
            </p>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-100 flex items-start justify-center p-4 sm:p-8 font-[Inter]">
      <div className="w-full max-w-4xl bg-white p-6 sm:p-10 rounded-2xl shadow-2xl space-y-8">
        <header className="text-center">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-indigo-800 flex items-center justify-center">
            <Volume2 className="mr-3 text-indigo-600" size={40} />
            Voice Synthesizer
          </h1>
          <p className="mt-2 text-lg text-gray-500">Read your text out loud with custom settings.</p>
        </header>

        {/* Text Input Area */}
        <section>
          <label htmlFor="tts-text" className="block text-lg font-semibold text-gray-700 mb-2">
            Text to Speak
          </label>
          <textarea
            id="tts-text"
            value={text}
            onChange={handleTextChange}
            rows={8}
            className="w-full p-4 border-2 border-gray-300 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 shadow-inner resize-none text-gray-800"
            placeholder="Enter the text you want the synthesizer to read..."
          />
        </section>

        {/* Controls and Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Voice Selector */}
          <div className="lg:col-span-1">
            <label htmlFor="voice-select" className="block text-lg font-semibold text-gray-700 mb-2">
              Select Voice
            </label>
            <select
              id="voice-select"
              value={voice ? voice.name : ''}
              onChange={handleVoiceChange}
              className="w-full p-3 border-2 border-gray-300 rounded-xl bg-white text-gray-800 focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 shadow-md appearance-none cursor-pointer"
            >
              {voices.length > 0 ? (
                voices.map((v, index) => (
                  <option key={index} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))
              ) : (
                <option value="" disabled>No voices available</option>
              )}
            </select>
            <p className="mt-1 text-xs text-gray-500">The available voices depend on your operating system and browser.</p>
          </div>

          {/* Rate and Pitch Sliders */}
          <div className="lg:col-span-2 space-y-5">
            <SettingsSlider
              label="Speech Rate (Speed)"
              value={rate}
              min={0.1}
              max={5.0}
              step={0.1}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              displayValue={rate.toFixed(1)}
            />
            <SettingsSlider
              label="Pitch"
              value={pitch}
              min={0.1}
              max={2.0}
              step={0.1}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              displayValue={pitch.toFixed(1)}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center flex-wrap pt-4">
          {!isSpeaking && (
            <ControlButton
              onClick={speak}
              icon={Play}
              label="Start Speaking"
              disabled={!text || !voice}
              className="bg-green-600 hover:bg-green-700 active:bg-green-800"
            />
          )}

          {isSpeaking && !isPaused && (
            <ControlButton
              onClick={pauseSpeech}
              icon={Pause}
              label="Pause Speech"
              className="bg-yellow-600 hover:bg-yellow-700 active:bg-yellow-800"
            />
          )}

          {isSpeaking && isPaused && (
            <ControlButton
              onClick={resumeSpeech}
              icon={Play}
              label="Resume Speech"
              className="bg-green-600 hover:bg-green-700 active:bg-green-800"
            />
          )}

          {(isSpeaking || isPaused) && (
            <ControlButton
              onClick={stopSpeech}
              icon={ListRestart}
              label="Stop and Reset Speech"
              className="bg-red-600 hover:bg-red-700 active:bg-red-800"
            />
          )}
        </div>

      </div>
    </div>
  );
};

export default App;
