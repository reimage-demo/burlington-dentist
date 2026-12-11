// Both the static preview and the published app keep speech assets beside the app directory.
const resource = file => new URL("../assets/speech/" + file, document.baseURI).href;
let engine;

function loadEngine() {
  if (!engine) {
    engine = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = resource("vosk-0.0.8.js");
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    }).then(() => window.Vosk.createModel(resource("english-small.tar.gz"), -1))
      .catch(error => { engine = undefined; throw error; });
  }
  return engine;
}

export function attachDictation({button, field, status, onCommit, setListening}) {
  let session;
  function announce(text) {
    status.hidden = !text;
    status.textContent = text;
  }

  function release(s, message) {
    if (session !== s) return;
    session = undefined;
    clearTimeout(s.timeout);
    s.stream?.getTracks().forEach(track => track.stop());
    s.source?.disconnect();
    s.capture?.disconnect();
    s.recognizer?.remove();
    s.context?.close().catch(() => {});
    if (s.committed !== undefined) field.value = s.committed;
    field.readOnly = false;
    setListening(false);
    button.disabled = false;
    button.removeAttribute("data-active");
    button.setAttribute("aria-label", "Voice to text");
    button.title = "Voice to text";
    announce(message);
  }

  function displayWords(s, text, final) {
    const separator = s.committed && text && !/\s$/.test(s.committed) ? " " : "";
    field.value = (s.committed + separator + text).slice(0, field.maxLength);
    field.scrollTop = field.scrollHeight;
    if (final) {
      s.committed = field.value;
      onCommit(field.value);
    }
  }

  function stop() {
    const s = session;
    if (!s) return;
    if (!s.capture) { release(s, ""); return; }
    if (s.stopping) return;
    s.stopping = true;
    button.disabled = true;
    announce("Finishing transcription…");
    s.stream.getTracks().forEach(track => track.stop());
    s.capture.port.postMessage("flush");
    s.timeout = setTimeout(() => release(s, "Dictation stopped. Review your text."), 8000);
  }

  async function start() {
    if (field.value.length >= field.maxLength) {
      announce("Your answer has reached the " + field.maxLength + "-character limit.");
      return;
    }
    const s = {};
    session = s;
    button.dataset.active = "";
    button.title = "Stop voice to text";
    button.setAttribute("aria-label", button.title);
    setListening(true);
    announce("Allow microphone access to use voice to text.");
    try {
      s.context = new AudioContext();
      const resumed = s.context.resume();
      resumed.catch(() => {}); // The browser may cancel a pending permission request.
      const stream = await navigator.mediaDevices.getUserMedia({audio: {channelCount: 1}});
      if (session !== s) { stream.getTracks().forEach(track => track.stop()); return; }
      s.stream = stream;
      announce("Preparing English voice to text. The first download is about 45 MB.");
      const [model] = await Promise.all([loadEngine(), resumed, s.context.audioWorklet.addModule(resource("capture.js"))]);
      if (session !== s) return;
      s.recognizer = new model.KaldiRecognizer(s.context.sampleRate);
      s.capture = new AudioWorkletNode(s.context, "story-voice-capture", {channelCount: 1, channelCountMode: "explicit"});
      s.source = s.context.createMediaStreamSource(stream);
      s.committed = field.value;
      field.readOnly = true;
      s.recognizer.on("partialresult", ({result}) => {
        if (session === s && !s.stopping) displayWords(s, result.partial, false);
      });
      s.recognizer.on("result", ({result}) => {
        if (session !== s) return;
        displayWords(s, result.text, true);
        if (s.finalRequested) release(s, "Dictation stopped. Review and edit your answer.");
        else if (field.value.length >= field.maxLength) stop();
      });
      s.recognizer.on("error", () => release(s, "Voice to text stopped. You can still type or use your keyboard’s microphone."));
      s.capture.port.onmessage = ({data}) => {
        if (session !== s) return;
        if (data === "end") {
          s.finalRequested = true;
          s.recognizer.retrieveFinalResult();
        } else s.recognizer.acceptWaveformFloat(data, s.context.sampleRate);
      };
      stream.getAudioTracks()[0].onended = stop;
      s.source.connect(s.capture);
      s.capture.connect(s.context.destination);
      announce("Listening… Speak, then tap stop.");
    } catch (error) {
      release(s, error?.name === "NotAllowedError"
        ? "Microphone access is off. Allow it in your browser settings, use your keyboard’s microphone, or type."
        : "Voice to text is unavailable. You can type or use your keyboard’s microphone.");
    }
  }

  const toggle = () => session ? stop() : start();
  const hide = () => { if (session) release(session, ""); };
  const visibility = () => { if (document.hidden) stop(); };
  if (window.AudioContext && window.AudioWorkletNode && window.WebAssembly && navigator.mediaDevices?.getUserMedia) {
    button.hidden = false;
    button.addEventListener("click", toggle);
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", visibility);
  } else {
    announce("You can type or use the microphone on your device’s keyboard.");
  }
  return () => {
    hide();
    button.removeEventListener("click", toggle);
    window.removeEventListener("pagehide", hide);
    document.removeEventListener("visibilitychange", visibility);
  };
}
