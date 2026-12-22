import React, { useEffect, useRef, useCallback, useState } from 'react'
import "./Footer.css";
import PlayCircleOutlineOutlinedIcon from '@material-ui/icons/PlayCircleOutlineOutlined';
import PauseCircleOutlineIcon from '@material-ui/icons/PauseCircleOutline';
import SkipPreviousOutlinedIcon from '@material-ui/icons/SkipPreviousOutlined';
import SkipNextOutlinedIcon from '@material-ui/icons/SkipNextOutlined';
import ShuffleOutlinedIcon from '@material-ui/icons/ShuffleOutlined';
import ReplayOutlinedIcon from '@material-ui/icons/ReplayOutlined';
import { Grid, Slider } from "@material-ui/core";
import PlaylistPlayIcon from "@material-ui/icons/PlaylistPlay";
import VolumeDownIcon from "@material-ui/icons/VolumeDown";
import { useDataLayervalue } from './DataLayer';
import { setShuffle, setRepeat } from './spotify';



function Footer() {
    const [{ token, item, playing, deviceId, positionMs, durationMs, shuffle, repeat, playbackSupported, queue, queueIndex }, dispatch] = useDataLayervalue();
    const audioRef = useRef(null);
    const [status, setStatus] = useState('');

    const authHeader = useCallback(() => ({
      Authorization: `Bearer ${window.localStorage.getItem('spotify_token') || token}`,
      'Content-Type': 'application/json',
    }), [token]);

    // Initialize HTML5 audio fallback
    useEffect(() => {
      if (playbackSupported) return;
      if (!audioRef.current) {
        const a = new Audio();
        a.preload = 'metadata';
        a.crossOrigin = 'anonymous';
        const onTime = () => {
          try {
            const pos = Math.floor((a.currentTime || 0) * 1000);
            const dur = isFinite(a.duration) ? Math.floor(a.duration * 1000) : durationMs;
            dispatch({ type: 'SET_PROGRESS', positionMs: pos, durationMs: dur || 0 });
          } catch (_) {}
        };
        const onMeta = () => {
          if (isFinite(a.duration)) {
            dispatch({ type: 'SET_PROGRESS', positionMs: 0, durationMs: Math.floor(a.duration * 1000) });
          }
        };
        const onPlay = () => { setStatus(''); dispatch({ type: 'SET_PLAYING', playing: true }); };
        const onPause = () => { setStatus(''); dispatch({ type: 'SET_PLAYING', playing: false }); };
        const onWaiting = () => setStatus('Buffering…');
        const onCanPlay = () => setStatus('');
        const onError = () => setStatus('Playback error');
        const onEnded = () => {
          const nxt = (queueIndex || 0) + 1;
          if (Array.isArray(queue) && nxt < queue.length) {
            dispatch({ type: 'SET_QUEUE_INDEX', index: nxt });
            dispatch({ type: 'SET_ITEM', item: queue[nxt] });
          } else {
            dispatch({ type: 'SET_PLAYING', playing: false });
            dispatch({ type: 'SET_PROGRESS', positionMs: 0, durationMs });
          }
        };
        a.addEventListener('timeupdate', onTime);
        a.addEventListener('loadedmetadata', onMeta);
        a.addEventListener('play', onPlay);
        a.addEventListener('pause', onPause);
        a.addEventListener('waiting', onWaiting);
        a.addEventListener('canplay', onCanPlay);
        a.addEventListener('error', onError);
        a.addEventListener('ended', onEnded);
        audioRef.current = a;
        return () => {
          a.removeEventListener('timeupdate', onTime);
          a.removeEventListener('loadedmetadata', onMeta);
          a.removeEventListener('play', onPlay);
          a.removeEventListener('pause', onPause);
          a.removeEventListener('waiting', onWaiting);
          a.removeEventListener('canplay', onCanPlay);
          a.removeEventListener('error', onError);
          a.removeEventListener('ended', onEnded);
          try { a.pause(); } catch (_) {}
        };
      }
    }, [playbackSupported, dispatch, queue, queueIndex, durationMs]);

    // Load and play current item preview in free mode
    useEffect(() => {
      if (!playbackSupported && audioRef.current) {
        const url = item?.preview_url || '';
        if (!url) return;
        if (audioRef.current.src !== url) {
          try { audioRef.current.pause(); } catch(_) {}
          audioRef.current.src = url;
        }
        if (playing) {
          setStatus('');
          audioRef.current.play().catch(() => setStatus('Playback blocked'));
        } else {
          audioRef.current.pause();
        }
      }
    }, [item?.preview_url, playing, playbackSupported]);

    const playPause = useCallback(async () => {
      if (!playbackSupported) {
        if (audioRef.current) {
          if (playing) { try { audioRef.current.pause(); } catch(_) {} }
          else { try { await audioRef.current.play(); setStatus(''); } catch(_) { setStatus('Playback blocked'); } }
        }
        dispatch({ type: 'SET_PLAYING', playing: !playing });
        return;
      }
      const url = `https://api.spotify.com/v1/me/player/${playing ? 'pause' : 'play'}`;
      try { await fetch(url, { method: 'PUT', headers: authHeader() }); } catch (e) {}
    }, [playing, authHeader, playbackSupported, dispatch]);

    const next = useCallback(async () => {
      if (!playbackSupported) {
        const nxt = (queueIndex || 0) + 1;
        if (Array.isArray(queue) && nxt < queue.length) {
          const t = queue[nxt];
          dispatch({ type: 'SET_ITEM', item: t });
          dispatch({ type: 'SET_QUEUE_INDEX', index: nxt });
          dispatch({ type: 'SET_PLAYING', playing: true });
        }
        return;
      }
      try { await fetch('https://api.spotify.com/v1/me/player/next', { method: 'POST', headers: authHeader() }); } catch (e) {}
    }, [authHeader, playbackSupported, queueIndex, queue, dispatch]);

    const previous = useCallback(async () => {
      if (!playbackSupported) {
        const prev = (queueIndex || 0) - 1;
        if (Array.isArray(queue) && prev >= 0) {
          const t = queue[prev];
          dispatch({ type: 'SET_ITEM', item: t });
          dispatch({ type: 'SET_QUEUE_INDEX', index: prev });
          dispatch({ type: 'SET_PLAYING', playing: true });
        }
        return;
      }
      try { await fetch('https://api.spotify.com/v1/me/player/previous', { method: 'POST', headers: authHeader() }); } catch (e) {}
    }, [authHeader, playbackSupported, queueIndex, queue, dispatch]);

    const setVolume = useCallback(async (v) => {
      if (!playbackSupported) {
        if (audioRef.current) audioRef.current.volume = Math.max(0, Math.min(1, (Array.isArray(v)? v[0] : v) / 100));
        return;
      }
      try { await fetch(`https://api.spotify.com/v1/me/player/volume?volume_percent=${Math.round(v)}`, { method: 'PUT', headers: authHeader() }); } catch (e) {}
    }, [authHeader, playbackSupported]);

    const onSeek = useCallback(async (v) => {
      const pos = Array.isArray(v) ? v[0] : v;
      if (!playbackSupported) {
        if (audioRef.current && isFinite(audioRef.current.duration)) {
          audioRef.current.currentTime = pos / 1000;
        }
        dispatch({ type: 'SET_PROGRESS', positionMs: pos, durationMs });
        return;
      }
      try {
        await fetch(`https://api.spotify.com/v1/me/player/seek?position_ms=${Math.round(pos)}`, { method: 'PUT', headers: authHeader() });
      } catch (e) {}
    }, [authHeader, playbackSupported, dispatch, durationMs]);

    const formatTime = (ms) => {
      if (!ms || ms < 0) return '0:00';
      const totalSeconds = Math.floor(ms / 1000);
      const m = Math.floor(totalSeconds / 60);
      const s = `${totalSeconds % 60}`.padStart(2, '0');
      return `${m}:${s}`;
    };

    const toggleShuffle = useCallback(async () => {
      try {
        await setShuffle(!shuffle);
        dispatch({ type: 'SET_SHUFFLE', shuffle: !shuffle });
      } catch (e) {}
    }, [shuffle, dispatch]);

    const cycleRepeat = useCallback(async () => {
      const order = ['off', 'context', 'track'];
      const next = order[(order.indexOf(repeat || 'off') + 1) % order.length];
      try {
        await setRepeat(next);
        dispatch({ type: 'SET_REPEAT', repeat: next });
      } catch (e) {}
    }, [repeat, dispatch]);

    const atStart = (queueIndex || 0) <= 0;
    const atEnd = !Array.isArray(queue) || queueIndex >= queue.length - 1;

    return (
        <div className="footer">
           <div className="footer__left">
              <img className="footer__albumlogo" 
              src={item?.album?.images?.[0]?.url || ''} alt=""/>
              <div className="footer__songInfo">
                  <h4>{item?.name || ''}</h4>
                  <p>{(item?.artists || []).map(a => a.name).join(', ')}</p>
              </div>
           </div>
           
           <div className="footer__center">
               <ShuffleOutlinedIcon onClick={toggleShuffle} className={`footer__toggle ${shuffle ? 'active' : ''}`}/>
                <SkipPreviousOutlinedIcon onClick={previous} className="footer__icon" style={{ opacity: atStart ? .4 : 1, pointerEvents: atStart ? 'none' : 'auto' }}/>
                {playing ? (
                  <PauseCircleOutlineIcon onClick={playPause} fontSize="large" className="footer__icon"/>
                ) : (
                  <PlayCircleOutlineOutlinedIcon onClick={playPause} fontSize="large" className="footer__icon"/>
                )}
                <SkipNextOutlinedIcon onClick={next} className="footer__icon" style={{ opacity: atEnd ? .4 : 1, pointerEvents: atEnd ? 'none' : 'auto' }}/>
                <ReplayOutlinedIcon onClick={cycleRepeat} className={`footer__toggle ${repeat !== 'off' ? 'active' : ''}`}/>
           </div>

           <div className="footer__right">
           <Grid container spacing={2}>
          <Grid item>
            <PlaylistPlayIcon />
          </Grid>
          <Grid item>
            <VolumeDownIcon />
          </Grid>
          <Grid item xs>
            <Slider aria-labelledby="continuous-slider" onChange={(_, v) => setVolume(Array.isArray(v)? v[0] : v)} />
          </Grid>
        </Grid>
        <Grid container spacing={1} alignItems="center">
          <Grid item>{formatTime(positionMs)}</Grid>
          <Grid item xs>
            <Slider
              value={Math.min(positionMs, durationMs) || 0}
              max={durationMs || 0}
              onChange={(_, v) => onSeek(v)}
            />
          </Grid>
          <Grid item>{formatTime(durationMs)}</Grid>
        </Grid>
        {status ? <div className="footer__status">{status}</div> : null}
          </div>
        
        </div>
    )
}

export default Footer
