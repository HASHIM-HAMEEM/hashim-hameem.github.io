// A cue is [publisher ID, start seconds, end seconds]. No speech is synthesized.
export function createPlayer(onTime, onStop, onError) {
  let audio = new Audio(),
    running = false,
    frame,
    waiting,
    queue = [],
    progress,
    serial = 0,
    rate = 1;
  function stop() {
    serial++;
    cancelAnimationFrame(frame);
    clearTimeout(waiting);
    audio.pause();
    audio.onended = audio.onerror = null;
    running = false;
    onStop();
  }
  function fail() {
    stop();
    onError(
      "Book audio unavailable. Check your connection and tap Replay to retry.",
    );
  }
  function start() {
    const [id, s = 0, e = Infinity] = queue.shift();
    const key = ++serial;
    if (audio.dataset.id != id || audio.error) {
      audio.pause();
      audio = new Audio("audio/" + id + ".mp3");
      audio.dataset.id = id;
    }
    audio.playbackRate = rate;
    const finish = () => {
      if (serial !== key) return;
      serial++;
      cancelAnimationFrame(frame);
      audio.pause();
      if (queue.length) waiting = setTimeout(start, 360);
      else {
        running = false;
        onStop();
      }
    };
    audio.onended = finish;
    audio.onerror = () => {
      if (serial === key) fail();
    };
    audio.currentTime = s;
    function tick() {
      if (serial !== key) return;
      let pos = audio.currentTime;
      if (!audio.seeking && pos >= e) return finish();
      if (!audio.seeking && audio.readyState > 1) {
        const end = Math.min(e, audio.duration);
        onTime(pos - s, end - s);
        progress?.(id, pos);
      }
      frame = requestAnimationFrame(tick);
    }
    audio
      .play()
      .then(tick)
      .catch(() => {
        if (serial === key) fail();
      });
  }
  return {
    stop,
    play(cues, update) {
      stop();
      queue = [...cues];
      progress = update;
      running = true;
      start();
    },
    get active() {
      return running;
    },
    get rate() {
      return rate;
    },
    toggleSpeed() {
      rate = rate === 1 ? 0.8 : 1;
      audio.playbackRate = rate;
    },
  };
}

// Leave breathing and response time between adjacent utterances on one recording.
export function continuous(cues) {
  const runs = [];
  for (const [id, start, end] of cues) {
    const prev = runs.at(-1);
    if (prev && prev[0] === id && start >= prev[2] && start - prev[2] < 12)
      prev[2] = end;
    else runs.push([id, start, end]);
  }
  return runs;
}
