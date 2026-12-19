package com.platformsports.app;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

@CapacitorPlugin(name = "CoachInlineDictation", permissions = {
  @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
})
public class CoachInlineDictationPlugin extends Plugin {
  private final Handler main = new Handler(Looper.getMainLooper());
  private SpeechRecognizer recognizer;
  private PluginCall active;
  private String partial = "";
  private final Runnable timeout = () -> {
    if (recognizer != null) finish(partial, partial.isEmpty() ? "No speech was recognized. Please try again." : null, false);
  };

  @PluginMethod
  public void start(PluginCall call) {
    main.post(() -> {
      if (active != null) { call.reject("Voice dictation is already running."); return; }
      active = call;
      partial = "";
      if (getPermissionState("microphone") != PermissionState.GRANTED) {
        requestPermissionForAlias("microphone", call, "microphonePermission");
      } else begin(call);
    });
  }

  @PermissionCallback
  private void microphonePermission(PluginCall call) {
    main.post(() -> {
      if (active != call) return;
      if (getPermissionState("microphone") == PermissionState.GRANTED) begin(call);
      else finish("", "Allow microphone access in Settings to use voice dictation.", false);
    });
  }

  private void begin(PluginCall call) {
    try {
      if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
        finish("", "Speech recognition is unavailable on this device.", false);
        return;
      }
      recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
      SpeechRecognizer current = recognizer;
      recognizer.setRecognitionListener(new RecognitionListener() {
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rms) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() {
          if (recognizer != current) return;
          main.removeCallbacks(timeout);
          main.postDelayed(timeout, 8000);
        }
        @Override public void onError(int error) {
          if (recognizer != current) return;
          if (!partial.isEmpty() && (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT)) {
            finish(partial, null, false);
          } else {
            String message = error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS
              ? "Allow microphone access to use voice dictation."
              : error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
              ? "No speech was recognized. Please try again."
              : "Voice recognition failed. Please try again.";
            finish("", message, false);
          }
        }
        @Override public void onResults(Bundle results) {
          if (recognizer != current) return;
          String text = best(results);
          if (text.isEmpty()) text = partial;
          finish(text, text.isEmpty() ? "No speech was recognized. Please try again." : null, false);
        }
        @Override public void onPartialResults(Bundle results) {
          if (recognizer != current) return;
          String text = best(results);
          if (!text.isEmpty()) partial = text;
        }
        @Override public void onEvent(int eventType, Bundle params) {}
      });
      Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
      intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
      intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("language", "pt-BR"));
      intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
      intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
      recognizer.startListening(intent);
      main.postDelayed(timeout, 60000);
    } catch (Exception ex) { finish("", "Unable to start voice recognition.", false); }
  }

  private String best(Bundle results) {
    if (results == null) return "";
    ArrayList<String> matches = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
    return matches == null || matches.isEmpty() || matches.get(0) == null ? "" : matches.get(0).trim();
  }

  @PluginMethod
  public void stop(PluginCall call) {
    main.post(() -> {
      if (active != null) {
        if (recognizer == null) finish("", null, true);
        else {
          try {
            recognizer.stopListening();
            main.removeCallbacks(timeout);
            main.postDelayed(timeout, 8000);
          } catch (Exception ex) { finish(partial, partial.isEmpty() ? "Unable to finish voice recognition." : null, false); }
        }
      }
      call.resolve();
    });
  }

  @PluginMethod
  public void cancel(PluginCall call) {
    main.post(() -> { if (active != null) finish("", null, true); call.resolve(); });
  }

  @Override protected void handleOnPause() {
    main.post(() -> { if (recognizer != null) finish("", null, true); });
    super.handleOnPause();
  }

  @Override protected void handleOnDestroy() {
    main.post(() -> { if (active != null) finish("", null, true); });
    super.handleOnDestroy();
  }

  private void finish(String transcript, String error, boolean cancelled) {
    PluginCall call = active;
    active = null;
    main.removeCallbacks(timeout);
    SpeechRecognizer current = recognizer;
    recognizer = null;
    if (current != null) {
      try { current.cancel(); } catch (Exception ignored) {}
      try { current.destroy(); } catch (Exception ignored) {}
    }
    partial = "";
    if (call == null) return;
    if (error != null) { call.reject(error); return; }
    JSObject result = new JSObject();
    result.put("transcript", transcript);
    result.put("cancelled", cancelled);
    call.resolve(result);
  }
}
