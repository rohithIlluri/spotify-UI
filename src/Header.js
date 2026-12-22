import { SearchOutlined } from '@material-ui/icons';
import React, { useCallback, useEffect, useRef, useState } from 'react'
import "./Header.css"
import { Avatar } from "@material-ui/core";
import { useDataLayervalue } from './DataLayer';
import { useHistory, useLocation } from 'react-router-dom';


function Header() {
const [{ user, playbackSupported }, dispatch] = useDataLayervalue();
const [value, setValue] = useState('');
const location = useLocation();
const history = useHistory();
const debounceRef = useRef(null);

useEffect(() => {
  // hydrate from querystring when landing on /search?q=
  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';
  setValue(q);
}, [location.search]);

const onChange = useCallback((e) => {
  const v = e.target.value;
  setValue(v);
  dispatch({ type: 'SET_SEARCH_QUERY', query: v });
  if (debounceRef.current) clearTimeout(debounceRef.current);
  debounceRef.current = setTimeout(() => {
    if (v && v.trim().length > 1) {
      history.push(`/search?q=${encodeURIComponent(v.trim())}`);
    }
  }, 350);
}, [dispatch, history]);
    return (
        <div className="header">
            {!playbackSupported && (
              <div style={{
                background:'#2a2a2a',
                border:'1px solid rgba(255,255,255,0.1)',
                borderRadius:12,
                padding:'10px 12px',
                marginRight:16,
                marginBottom:8,
                color:'#fff'
              }}>
                Playback is limited in free mode. Previews will play in-browser.
              </div>
            )}
            <div className="header__left">
                
                <SearchOutlined/>
                <input placeholder="Search for Artists, Songs, Albums,.." 
                type="text"
                value={value}
                onChange={onChange}
                />
            </div>

            <div className="header__right">
                <Avatar src={user?.images?.[0]?.url} alt={user?.display_name || ''}/>
                
                <h4>{user?.display_name || ''}</h4>
                   
            </div>
        </div>
    );
};

export default Header
