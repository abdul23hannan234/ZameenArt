// import AsyncStorage from "@react-native-async-storage/async-storage";
import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { persistReducer, persistStore } from "redux-persist";
// `index.js` is already inside `redux/store`, so the slice is one level up.
import HomeDataSlice from "../Slices/HomeDataSlice.js";


// AsyncStorage is intentionally disabled. This keeps Redux data only while
// the app is open and avoids an undefined storage reference.
const memoryStorage = {
  getItem: async () => null,
  setItem: async () => undefined,
  removeItem: async () => undefined,
};

// Persist configuration
const persistConfig = {
  key: "root",
  // storage: AsyncStorage,
  storage: memoryStorage,
  // `home` contains only profile metadata, so it is safe to restore on app launch.
  // Do not put passwords or access tokens in this store.
};

// Combine reducers
const rootReducer = combineReducers({
  home: HomeDataSlice,

});

// Wrap the rootReducer with persistReducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Create store
const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // Disable checks for serializable actions due to persist
    }),
});

// Create persistor
const persistor = persistStore(store);

export { persistor, store };
