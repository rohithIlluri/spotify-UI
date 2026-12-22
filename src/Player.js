import React, { useEffect, useRef } from "react" ;
import "./Player.css"
import Sidebar from "./Sidebar";
import Body from "./Body";
import Footer from "./Footer";
import { useDataLayervalue } from "./DataLayer";

function Player({ spotify }) {
  const [{ token }, dispatch] = useDataLayervalue();
  const playerRef = useRef(null);

  useEffect(() => {
    if (!token) return;

    // Ensure SDK is loaded once
    const loadSDK = () => new Promise((resolve) => {
      if (window.Spotify && window.Spotify.Player) return resolve();
      const script = document.createElement('script');
      script.id = 'spotify-player';
      script.type = 'text/javascript';
      script.async = true;
      script.defer = true;
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.onload = () => resolve();
      document.body.appendChild(script);
    });

    let isCancelled = false;

    const init = async () => {
      await loadSDK();

      window.onSpotifyWebPlaybackSDKReady = () => {
        if (isCancelled) return;
        const player = new window.Spotify.Player({
          name: 'Web Player',
          getOAuthToken: cb => {
            const t = window.localStorage.getItem('spotify_token') || token;
            cb(t);
          },
          volume: 0.5,
        });

        playerRef.current = player;

        player.addListener('ready', ({ device_id }) => {
          dispatch({ type: 'SET_DEVICE_ID', deviceId: device_id });
          // Try to transfer playback to this device
          try {
            fetch('https://api.spotify.com/v1/me/player', {
              method: 'PUT',
              headers: {
                Authorization: `Bearer ${window.localStorage.getItem('spotify_token') || token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ device_ids: [device_id], play: false }),
            });
          } catch (e) {}
        });

        player.addListener('not_ready', () => {});

        player.addListener('player_state_changed', (state) => {
          if (!state) return;
          const current = state.track_window?.current_track || null;
          dispatch({ type: 'SET_PLAYING', playing: !state.paused });
          if (current) dispatch({ type: 'SET_ITEM', item: current });
          dispatch({ type: 'SET_PROGRESS', positionMs: state.position, durationMs: state.duration });
        });

        player.connect();
      };
    };

    init();
    return () => {
      isCancelled = true;
      try { playerRef.current && playerRef.current.disconnect(); } catch (e) {}
    };
  }, [token, dispatch]);

  return (
    <div>
      <div className="player">
        <div className="player__body">
          <Sidebar/>
          <Body spotify={spotify}/>
        </div>
      </div>

      <Footer/>
    </div>
  )
}

export default Player
