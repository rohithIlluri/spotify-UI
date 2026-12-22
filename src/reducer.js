export const intialState = {
    user: null,
    playlists: [],
    playing: false,
    item: null,
    token: null,
    deviceId: null,
    searchQuery: '',
    searchResults: null,
    positionMs: 0,
    durationMs: 0,
    shuffle: false,
    repeat: 'off',
    playbackSupported: true,
    queue: [],
    queueIndex: -1,
};

const reducer = (state,action) => {
 console.log(action);

//action --> type , [paylod]

  switch(action.type) {
 case 'SET_USER':
     return {
         ...state,
         user: action.user
     };

     case'SET_TOKEN':
     return{
         ...state,
         token:action.token,
     };

     case 'SET_PLAYLISTS':
     return{
         ...state,
         playlists:action.playlists,
     }

     case 'SET_DISCOVER_WEEKLY':
         return{
             ...state,
             discover_weekly:action.discover_weekly,
         }

    case 'SET_DEVICE_ID':
      return {
        ...state,
        deviceId: action.deviceId,
      };

    case 'SET_PLAYING':
      return {
        ...state,
        playing: action.playing,
      };

    case 'SET_ITEM':
      return {
        ...state,
        item: action.item,
      };

    case 'SET_SEARCH_QUERY':
      return {
        ...state,
        searchQuery: action.query,
      };

    case 'SET_SEARCH_RESULTS':
      return {
        ...state,
        searchResults: action.results,
      };

    case 'SET_PROGRESS':
      return {
        ...state,
        positionMs: action.positionMs,
        durationMs: action.durationMs,
      };

    case 'SET_SHUFFLE':
      return {
        ...state,
        shuffle: !!action.shuffle,
      };

    case 'SET_REPEAT':
      return {
        ...state,
        repeat: action.repeat || 'off',
      };

    case 'SET_PLAYBACK_SUPPORTED':
      return {
        ...state,
        playbackSupported: !!action.value,
      };

    case 'SET_QUEUE':
      return {
        ...state,
        queue: Array.isArray(action.queue) ? action.queue : [],
      };

    case 'SET_QUEUE_INDEX':
      return {
        ...state,
        queueIndex: typeof action.index === 'number' ? action.index : -1,
      };


     default:
     return state;
 }
}
  

export default reducer;