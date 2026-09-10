import { createSlice } from "@reduxjs/toolkit";


const initialState = {
    user: {},
    name: "",
    role: "",
    profileCompleted: false,
    loading: false,
};

const homeSlice = createSlice({
    name: "home",
    initialState,
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload
        },
        setName: (state, action) => {
            state.name = action.payload
        },
        setRole: (state, action) => {
            state.role = action.payload
        },
        setProfileCompleted: (state, action) => {
            state.profileCompleted = action.payload
        },
        setLoading: (state, action) => {
            state.loading = action.payload
        },
        clearSession: (state) => {
            state.user = {};
            state.name = "";
            state.role = "";
            state.profileCompleted = false;
            state.loading = false;
        },
    },
});

export const {
    setUser,
    setName,
    setRole,
    setProfileCompleted,
    setLoading,
    clearSession
} = homeSlice.actions;

export default homeSlice.reducer;
