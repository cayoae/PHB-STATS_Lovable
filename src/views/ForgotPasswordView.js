// src/views/ForgotPasswordView.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import phbLogo from '../assets/Logo.jpeg';

export const ForgotPasswordView = () => {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const handlePasswordReset = async (event) => {
        event.preventDefault();
        setMessage('');
        setError('');
        setLoading(true);

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin + '/update-password',
            });

            if (error) throw error;

            setMessage('Se o endereço de e-mail informado estiver cadastrado em nossa base, você receberá em breve um e-mail com instruções para redefinir sua senha.');

        } catch (error) {
            setError(error.message);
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
                    <h2 className="text-2xl font-semibold text-white">Redefinir sua senha</h2>
                    <p className="text-slate-400 mt-2">
                        Enviaremos um link para o seu e-mail para você criar uma nova senha.
                    </p>
                    {message && <p className="mt-4 text-green-400">{message}</p>}
                    {error && <p className="mt-4 text-red-500">{error}</p>}
                </div>

                <div className="bg-slate-900/70 rounded-xl shadow-2xl p-8">
                    <form onSubmit={handlePasswordReset} className="space-y-6">
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-300">
                                E-mail de cadastro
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
                            <button
                                type="submit"
                                disabled={loading || message}
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 transition-colors disabled:opacity-50"
                            >
                                {loading ? 'Enviando...' : 'Enviar Link de Redefinição'}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="mt-6 text-center">
                    <p className="text-sm text-slate-400">
                        Lembrou da senha?{' '}
                        <Link to="/" className="font-bold text-sky-400 hover:text-sky-300">
                            Voltar para o login
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};
