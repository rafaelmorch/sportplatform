package com.platformsports.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;

@CapacitorPlugin(name = "CoachDictation")
public class CoachDictationPlugin extends Plugin {
  @PluginMethod
  public void dictate(PluginCall call) {
    Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("language", "pt-BR"));
    intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
    try {
      startActivityForResult(call, intent, "dictationResult");
    } catch (ActivityNotFoundException ex) {
      call.reject("Speech recognition is unavailable on this device.");
    } catch (Exception ex) {
      call.reject("Unable to start speech recognition.");
    }
  }

  @ActivityCallback
  private void dictationResult(PluginCall call, ActivityResult result) {
    if (call == null) return;
    JSObject response = new JSObject();
    if (result.getResultCode() == Activity.RESULT_CANCELED) {
      response.put("cancelled", true);
      call.resolve(response);
      return;
    }
    Intent data = result.getData();
    if (result.getResultCode() != Activity.RESULT_OK || data == null) {
      call.reject("Speech recognition did not return a result.");
      return;
    }
    ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
    if (matches == null || matches.isEmpty() || matches.get(0).trim().isEmpty()) {
      call.reject("No speech was recognized.");
      return;
    }
    response.put("transcript", matches.get(0));
    call.resolve(response);
  }
}
