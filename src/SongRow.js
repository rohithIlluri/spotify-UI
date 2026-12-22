import React, { useCallback, useMemo } from 'react'
import "./SongRow.css";
import { useDataLayervalue } from './DataLayer';
import { play, transferPlayback } from './spotify';

function SongRow({track="test"}) {
    const [{ deviceId, playbackSupported, queue, queueIndex }, dispatch] = useDataLayervalue();
    const isPlayable = useMemo(() => playbackSupported || !!track?.preview_url, [playbackSupported, track?.preview_url]);
    const onClick = useCallback(async () => {
        if (!isPlayable) return;
        try {
            if (!playbackSupported) {
              const list = Array.isArray(queue) && queue.length ? queue : [track];
              const idx = Array.isArray(queue) && queue.length ? queueIndex + 1 : 0;
              dispatch({ type: 'SET_QUEUE', queue: list });
              dispatch({ type: 'SET_QUEUE_INDEX', index: idx });
              dispatch({ type: 'SET_ITEM', item: list[idx] });
              dispatch({ type: 'SET_PLAYING', playing: true });
              return;
            }
            if (deviceId) { await transferPlayback(deviceId, false); }
            if (track?.uri) {
              await play({ uris: [track.uri] });
              dispatch({ type: 'SET_ITEM', item: track });
              dispatch({ type: 'SET_PLAYING', playing: true });
            }
        } catch (e) {
            console.error('play track failed', e);
            alert('Playback failed. If you are not Premium or have no active device, open Spotify app or re-login.');
        }
    }, [track, deviceId, dispatch, playbackSupported, queue, queueIndex, isPlayable]);
    return (
        <div className={`songRow ${!isPlayable ? 'disabled' : ''}`} onClick={onClick}>
            <img className="songRow__album" src={track?.album?.images?.[0]?.url || ''} alt="" />
            <div className="songRow__info">
                <h1>{track?.name || ''}</h1>
                <p>
                    {Array.isArray(track?.artists) ? track.artists.map((artist)=> artist?.name).join(",") : ''}
                    {track?.album?.name ? ` • ${track.album.name}` : ''}
                </p>
            </div>
            
        </div>
    )
}

export default SongRow

