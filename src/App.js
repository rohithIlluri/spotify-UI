import React , { useEffect} from "react";
import './App.css';
import Login from './Login';
import {getTokenFromUrl} from "./spotify";
import SpotifyWebApi from "spotify-web-api-js";
import Player from './Player';
import {useDataLayervalue} from './DataLayer';
import { getPlaybackState } from './spotify';
import { Switch, Route, Redirect } from 'react-router-dom';
// import Body from './Body';


const spotify = new SpotifyWebApi();


function App() {

   
   const [{ token},dispatch] = useDataLayervalue();

  
    useEffect(() => {
      const hash = getTokenFromUrl();
      window.location.hash = "";
      const _token = hash.access_token || window.localStorage.getItem('spotify_token');
       
      if(_token) {
         try { window.localStorage.setItem('spotify_token', _token); } catch(e) {}
         dispatch({
           type:"SET_TOKEN",
           token:_token,
         })

        
         spotify.setAccessToken(_token);

         spotify.getMe().then(user => {
           console.log('person', user);
         
            dispatch({
              type: 'SET_USER',
              user: user,
            })
          }).catch((e)=> console.error('getMe error', e));

          spotify.getUserPlaylists().then((playlists) =>{
            dispatch({
              type:"SET_PLAYLISTS",
              playlists,
            });
          }).catch((e)=> console.error('getUserPlaylists error', e));

          // Try to get user's first playlist as fallback if Discover Weekly isn't available
          spotify.getUserPlaylists().then((playlists) => {
            if (playlists?.items?.length > 0) {
              const firstPlaylist = playlists.items[0];
              return spotify.getPlaylist(firstPlaylist.id);
            }
            // Fallback to a public playlist if user has no playlists
            return spotify.getPlaylist('37i9dQZEVXcJZyENOWUFoW'); // Today's Top Hits
          }).then(response => 
             dispatch({
              type:"SET_DISCOVER_WEEKLY",
              discover_weekly:response,
            })
            ).catch((e)=> console.error('getPlaylist error', e))

          // Hydrate playback state
          getPlaybackState().then((state) => {
            if (state && state.item) {
              dispatch({ type: 'SET_ITEM', item: state.item });
              dispatch({ type: 'SET_PLAYING', playing: !state.is_playing ? false : true });
              dispatch({ type: 'SET_PROGRESS', positionMs: state.progress_ms || 0, durationMs: state.item.duration_ms || 0 });
              if (typeof state.shuffle_state === 'boolean') {
                dispatch({ type: 'SET_SHUFFLE', shuffle: state.shuffle_state });
              }
              if (state.repeat_state) {
                dispatch({ type: 'SET_REPEAT', repeat: state.repeat_state });
              }
            }
          }).catch((e) => {
            if (e && e.status === 403) {
              dispatch({ type: 'SET_PLAYBACK_SUPPORTED', value: false });
            }
          });
      }
    }, [dispatch]);

return (
    <div className="app">
     {
       token ? (
        <Switch>
          <Route path="/login">
            <Redirect to="/" />
          </Route>
          <Route exact path="/" component={Player} />
          <Route exact path="/search" component={Player} />
          <Route path="/playlist/:id" component={Player} />
        </Switch>
       ) : (
         <Login/>
       )
     }
    </div>
  );
}

export default App;
