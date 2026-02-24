import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('exportify_token'));
    const [loading, setLoading] = useState(true);

    // Pending auth data held between credential validation and OTP verification
    const [pendingAuth, setPendingAuth] = useState(null);

    const API_URL = 'http://localhost:8000';

    useEffect(() => {
        const validateToken = async () => {
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(`${API_URL}/auth/me`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });

                if (response.ok) {
                    const userData = await response.json();
                    setUser(userData);
                } else {
                    // Token expired or invalid
                    logout();
                }
            } catch (error) {
                console.error('Auth validation error:', error);
            } finally {
                setLoading(false);
            }
        };

        validateToken();
    }, [token]);

    // Step 1: Validate credentials only — don't set token yet
    const validateLogin = async (email, password) => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            // Hold credentials — will finalize after OTP
            setPendingAuth({ type: 'login', data });
            return { success: true };
        } else {
            return { success: false, message: data.detail || 'Login failed' };
        }
    };

    // Step 1: Validate signup — don't set token yet
    const validateSignup = async (email, name, password) => {
        const response = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, name, password })
        });

        const data = await response.json();

        if (response.ok) {
            // Hold credentials — will finalize after OTP
            setPendingAuth({ type: 'signup', data });
            return { success: true };
        } else {
            return { success: false, message: data.detail || 'Signup failed' };
        }
    };

    // Step 3: Called after OTP verification succeeds — finalize the session
    const completeTwoFactor = () => {
        if (!pendingAuth) return { success: false, message: 'No pending authentication' };

        const { data } = pendingAuth;
        setToken(data.access_token);
        setUser(data.user);
        localStorage.setItem('exportify_token', data.access_token);
        setPendingAuth(null);
        return { success: true };
    };

    // Legacy direct login (kept for backward compat if needed)
    const login = async (email, password) => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            setToken(data.access_token);
            setUser(data.user);
            localStorage.setItem('exportify_token', data.access_token);
            return { success: true };
        } else {
            return { success: false, message: data.detail || 'Login failed' };
        }
    };

    // Legacy direct signup (kept for backward compat if needed)
    const signup = async (email, name, password) => {
        const response = await fetch(`${API_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, name, password })
        });

        const data = await response.json();

        if (response.ok) {
            setToken(data.access_token);
            setUser(data.user);
            localStorage.setItem('exportify_token', data.access_token);
            return { success: true };
        } else {
            return { success: false, message: data.detail || 'Signup failed' };
        }
    };

    const cancelPendingAuth = () => {
        setPendingAuth(null);
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        setPendingAuth(null);
        localStorage.removeItem('exportify_token');
    };

    return (
        <AuthContext.Provider value={{
            user, token, loading, pendingAuth,
            login, signup,
            validateLogin, validateSignup,
            completeTwoFactor, cancelPendingAuth,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
