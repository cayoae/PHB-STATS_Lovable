// src/views/LoginView.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import phbLogo from '../assets/Logo.jpeg';

export const LoginView = () => {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState(null);

    const handleLogin = async (event) => {
        event.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: email,
                password: password,
            });

            if (error) throw error;
            // The onAuthStateChange listener in App.js will handle the redirect.

        } catch (error) {
            // --- UPDATED ERROR HANDLING ---
            // Check for the specific error message from Supabase
            if (error.message.includes("Invalid login credentials")) {
                setError("E-mail ou senha inválidos. Por favor, tente novamente.");
            } else {
                setError("Ocorreu um erro ao tentar fazer login. Tente mais tarde.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-800 text-slate-200">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="flex justify-center items-center mb-4">
                        <img src={phbLogo} alt="PHBStats Logo" className="w-48 h-48 rounded-full" />
                    </div>
                    <p className="text-slate-400">Acesse sua conta para continuar.</p>
                    {/* The error message will now be more user-friendly */}
                    {error && <p className="mt-4 text-red-500 bg-red-900/50 p-3 rounded-md">{error}</p>}
                </div>

                <div className="bg-slate-900/70 rounded-xl shadow-2xl p-8">
                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-300">
                                E-mail
                            </label>
                            <div className="mt-1">
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-md py-3 px-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
                                    placeholder="voce@exemplo.com"
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <label htmlFor="password" className="block text-sm font-medium text-slate-300">
                                    Senha
                                </label>
                                <div className="text-sm">
                                    <Link to="/forgot-password" className="font-medium text-sky-400 hover:text-sky-300">
                                        Esqueceu a senha?
                                    </Link>
                                </div>
                            </div>
                            <div className="mt-1">
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-md py-3 px-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
                                    placeholder="Sua senha"
                                />
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 transition-colors disabled:opacity-50"
                            >
                                {loading ? 'Entrando...' : 'Entrar'}
                            </button>
                        </div>
                    </form>
                </div>
                
                <div className="mt-6 text-center">
                    <p className="text-sm text-slate-400">
                        Não tem uma conta?{' '}
                        <Link to="/signup" className="font-bold text-sky-400 hover:text-sky-300">
                            Crie uma agora
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};
