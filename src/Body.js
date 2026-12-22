import { FavoriteOutlined, MoreHoriz, PlayCircleFilledOutlined } from '@material-ui/icons';
import React, { useEffect } from 'react'
import "./Body.css";
import { useDataLayervalue } from './DataLayer';
import Header from "./Header";
import SongRow from "./SongRow";
import { FixedSizeList as List } from 'react-window';
import { useLocation, useParams } from 'react-router-dom';
import { getPlaylist, searchAll, play, transferPlayback } from './spotify';

function Body({spotify}) {
    const [{ discover_weekly, searchResults, deviceId, playbackSupported }, dispatch]= useDataLayervalue(); 
    const location = useLocation();
    const params = useParams();

    useEffect(() => {
      const isSearch = location.pathname.startsWith('/search');
      const isPlaylist = location.pathname.startsWith('/playlist/');
      if (isSearch) {
        const q = new URLSearchParams(location.search).get('q') || '';
        if (q.trim().length > 1) {
          searchAll(q.trim()).then((res) => {
            dispatch({ type: 'SET_SEARCH_RESULTS', results: res });
          }).catch(() => {});
        }
      } else if (isPlaylist) {
        const id = params.id;
        if (id) {
          const fields = 'name,images,description,followers.total,tracks(items(added_at,track(id,name,artists(name,id),album(name,images),duration_ms,popularity)),total)';
          getPlaylist(id, fields).then((pl) => {
            dispatch({ type: 'SET_DISCOVER_WEEKLY', discover_weekly: pl });
            if (!playbackSupported) {
              const items = (pl?.tracks?.items || [])
                .map(t => t.track)
                .filter(Boolean)
                .filter(t => !!t.preview_url);
              dispatch({ type: 'SET_QUEUE', queue: items });
              dispatch({ type: 'SET_QUEUE_INDEX', index: -1 });
            }
          }).catch(() => {});
        }
      }
    }, [location.pathname, location.search, params.id, dispatch, playbackSupported]);

    return (
        <div className="body">
          <Header spotify={spotify}/>
           
           <div className="body__info">
               <img src={discover_weekly?.images?.[0]?.url || ''} alt="" />
               <div className="body__infoText">
                <strong>PLAYLIST</strong>
                <h2>{discover_weekly?.name || 'Discover Weekly'}</h2>
                <p>{discover_weekly?.description || ''}</p>
               </div>
               </div>

               <div className="body__songs">
                   <div className="body__icons">
                       <PlayCircleFilledOutlined className="body__shuffle" onClick={async () => {
                         try {
                           if (deviceId) { await transferPlayback(deviceId, false); }
                           const contextUri = discover_weekly?.uri;
                           if (contextUri) {
                             await play({ context_uri: contextUri });
                           }
                         } catch (e) {}
                       }}/>
                       <FavoriteOutlined fontSize="large"/>
                       <MoreHoriz />
                   </div>

{/*list of songs */}
               
               {location.pathname.startsWith('/search') && searchResults ? (
                 <div className="cards">
                   {(searchResults?.albums?.items || []).slice(0,6).map((a, idx) => (
                     <div key={`al-${idx}`} className="card">
                       <img loading="lazy" src={a?.images?.[0]?.url || ''} alt="" />
                       <div className="card__content">
                         <h4 className="card__title">{a?.name}</h4>
                         <p className="card__subtitle">Album</p>
                       </div>
                     </div>
                   ))}
                   {(searchResults?.playlists?.items || []).slice(0,6).map((p, idx) => (
                     <div key={`pl-${idx}`} className="card">
                       <img loading="lazy" src={p?.images?.[0]?.url || ''} alt="" />
                       <div className="card__content">
                         <h4 className="card__title">{p?.name}</h4>
                         <p className="card__subtitle">Playlist</p>
                       </div>
                     </div>
                   ))}
                   {(searchResults?.artists?.items || []).slice(0,6).map((ar, idx) => (
                     <div key={`ar-${idx}`} className="card">
                       <img loading="lazy" src={ar?.images?.[0]?.url || ''} alt="" />
                       <div className="card__content">
                         <h4 className="card__title">{ar?.name}</h4>
                         <p className="card__subtitle">Artist</p>
                       </div>
                     </div>
                   ))}
                 </div>
               ) : (
                 Array.isArray(discover_weekly?.tracks?.items) ? (
                   <List height={400} itemCount={discover_weekly.tracks.items.length} itemSize={64} width={'100%'}>
                     {({ index, style }) => (
                       <div style={style}>
                         <SongRow track={discover_weekly.tracks.items[index]?.track} />
                       </div>
                     )}
                   </List>
                 ) : null
               )}
               </div>
        
        
        </div>
    )
}

export default Body
