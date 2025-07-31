// src/views/UpdatePasswordView.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import phbLogo from '../assets/Logo.jpeg';

export const UpdatePasswordView = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleUpdatePassword = async (event) => {
        event.preventDefault();
        setError('');
        setMessage('');
        setLoading(true);

        try {
            const { error } = await supabase.auth.updateUser({ password: password });

            if (error) throw error;

            setMessage('Senha atualizada com sucesso! Redirecionando para o login...');
            
            // Log out the user and redirect to login after a short delay
            setTimeout(() => {
                supabase.auth.signOut();
                navigate('/');
            }, 3000);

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
                    <h2 className="text-2xl font-semibold text-white">Crie uma nova senha</h2>
                    <p className="text-slate-400 mt-2">
                        Digite sua nova senha abaixo.
                    </p>
                    {message && <p className="mt-4 text-green-400">{message}</p>}
                    {error && <p className="mt-4 text-red-500">{error}</p>}
                </div>

                <div className="bg-slate-900/70 rounded-xl shadow-2xl p-8">
                    <form onSubmit={handleUpdatePassword} className="space-y-6">
                        <div>
                            {/* --- THIS IS THE CORRECTED LINE --- */}
                            <label htmlFor="new-password" className="block text-sm font-medium text-slate-300">
                                Nova Senha
                            </label>
                            <div className="mt-1">
                                <input
                                    id="new-password"
                                    name="password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-md py-3 px-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
                                    placeholder="Sua nova senha"
                                />
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={loading || message}
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 transition-colors disabled:opacity-50"
                            >
                                {loading ? 'Atualizando...' : 'Atualizar Senha'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};
