
import { useState, useCallback, useEffect, useRef } from 'react';

export function useVoice() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      // Auto-detect language or default to Bngali/English
      recognitionRef.current.lang = 'bn-BD'; // Defaulting to Bengali

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setTranscript(finalTranscript);
        }
      };

      recognitionRef.current.onend = () => {
        if (isListening) {
          recognitionRef.current.start();
        }
      };
    }
  }, [isListening]);

  const startListening = useCallback(() => {
    setIsListening(true);
    setTranscript('');
    try {
      recognitionRef.current?.start();
    } catch (e) {
      console.error("Listening error", e);
    }
  }, []);

  const stopListening = useCallback(() => {
    setIsListening(false);
    recognitionRef.current?.stop();
  }, []);

  const speak = useCallback((text: string, lang: 'bn-BD' | 'en-US' = 'bn-BD') => {
    if (!window.speechSynthesis) return;
    
    // Stop any current speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    
    // Try to find a better voice if available
    const voices = window.speechSynthesis.getVoices();
    const targetedVoice = voices.find(v => v.lang.includes(lang.split('-')[0]));
    if (targetedVoice) {
      utterance.voice = targetedVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  const setLanguage = (lang: string) => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = lang;
    }
  };

  return {
    isListening,
    transcript,
    isSpeaking,
    startListening,
    stopListening,
    speak,
    setLanguage
  };
}
