// src/views/SignUpView.js
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import phbLogo from '../assets/Logo.jpeg';
import { PasswordStrengthMeter } from '../PasswordStrengthMeter';

// --- SVG Icon Component for Show/Hide Password ---
const EyeIcon = ({ show, onClick }) => (
    <button type="button" onClick={onClick} className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-white">
        {show ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
            </svg>
        ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zM10 12a2 2 0 110-4 2 2 0 010 4z" clipRule="evenodd" />
                <path d="M2 10s3.939 7 8 7a9.958 9.958 0 004.512-1.074l-1.78-1.781A4 4 0 0110 14a4 4 0 110-8 4 4 0 011.074.168l-1.78-1.781A9.958 9.958 0 002 10z" />
            </svg>
        )}
    </button>
);


export const SignUpView = () => {
    const [loading, setLoading] = useState(false);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleSignUp = async (event) => {
        event.preventDefault();
        setMessage('');
        setError('');

        if (password !== confirmPassword) {
            setError('As senhas não coincidem.');
            return;
        }

        setLoading(true);

        try {
            const { data, error } = await supabase.auth.signUp({
                email: email,
                password: password,
                options: {
                    data: {
                        display_name: `${firstName} ${lastName}`.trim(),
                    },
                },
            });

            if (error) throw error;

            if (data.user && data.user.identities && data.user.identities.length === 0) {
                 setError('Este e-mail já está em uso. Tente fazer login ou redefinir sua senha.');
            } else {
                setMessage('Cadastro realizado com sucesso! Por favor, verifique seu e-mail para confirmar sua conta.');
            }

        } catch (error) {
            // --- UPDATED ERROR HANDLING ---
            if (error.message.includes("User already registered")) {
                setError('Este e-mail já está cadastrado. Tente fazer o login.');
            } else if (error.message.includes("Password should be at least 6 characters")) {
                setError('A senha deve ter pelo menos 6 caracteres.');
            }
            else {
                setError('Ocorreu um erro ao criar a conta. Tente mais tarde.');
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
                    <h2 className="text-2xl font-semibold text-white">Crie sua conta</h2>
                    <p className="text-slate-400 mt-2">Comece sua jornada nas análises esportivas.</p>
                    {message && <p className="mt-4 text-green-400 bg-green-900/50 p-3 rounded-md">{message}</p>}
                    {error && <p className="mt-4 text-red-500 bg-red-900/50 p-3 rounded-md">{error}</p>}
                </div>

                <div className="bg-slate-900/70 rounded-xl shadow-2xl p-8">
                    <form onSubmit={handleSignUp} className="space-y-4">
                        <div className="flex gap-4">
                            <div className="w-1/2">
                                <label htmlFor="firstName" className="block text-sm font-medium text-slate-300">Nome</label>
                                <input id="firstName" name="firstName" type="text" required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                            </div>
                            <div className="w-1/2">
                                <label htmlFor="lastName" className="block text-sm font-medium text-slate-300">Sobrenome</label>
                                <input id="lastName" name="lastName" type="text" required value={lastName} onChange={(e) => setLastName(e.target.value)} className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-slate-300">E-mail</label>
                            <input id="email" name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                        </div>

                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-slate-300">Senha</label>
                            <div className="relative mt-1">
                                <input id="password" name="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                                <EyeIcon show={showPassword} onClick={() => setShowPassword(!showPassword)} />
                            </div>
                            <PasswordStrengthMeter password={password} />
                        </div>

                        <div>
                            <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-300">Confirmar Senha</label>
                            <div className="relative mt-1">
                                <input id="confirm-password" name="confirm-password" type={showConfirmPassword ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-md py-2 px-3 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                                <EyeIcon show={showConfirmPassword} onClick={() => setShowConfirmPassword(!showConfirmPassword)} />
                            </div>
                        </div>

                        <div className="pt-2">
                            <button type="submit" disabled={loading || message} className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-bold text-white bg-sky-500 hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 transition-colors disabled:opacity-50">
                                {loading ? 'Criando conta...' : 'Criar Conta'}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="mt-6 text-center">
                    <p className="text-sm text-slate-400">
                        Já tem uma conta?{' '}
                        <Link to="/" className="font-bold text-sky-400 hover:text-sky-300">
                            Faça login
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};
