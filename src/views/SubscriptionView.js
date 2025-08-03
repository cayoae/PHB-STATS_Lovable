// src/views/SubscriptionView.js

import React, { useState, useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBasketball, faBaseball, faFootball, faFutbol } from '@fortawesome/free-solid-svg-icons';
import { loadStripe } from '@stripe/stripe-js';
import { supabase } from '../supabaseClient';
import { useSubscription } from '../SubscriptionContext';

const sportsData = [
    { 
        id: '1d0a9601-859b-4f9d-941b-bc0f3f1839ce', name: 'Basketball', icon: faBasketball,
        prices: { monthly: 'price_1RrpQcRxsfrFUxOBuISwo3iD', quarterly: 'price_1RrpS4RxsfrFUxOBytt0p9sm', annual: 'price_1RrpSMRxsfrFUxOBn3ugrtgW' }
    },
    { 
        id: '6520f2f9-0af2-4864-9415-0f8b010678e1', name: 'Soccer', icon: faFutbol,
        prices: { monthly: 'price_1RrpTERxsfrFUxOBaVHth1JA', quarterly: 'price_1RrpTVRxsfrFUxOBI8u0CzXr', annual: 'price_1RrpTgRxsfrFUxOB9zGvcZW1' }
    },
    { 
        id: 'ae3b5f31-df39-4228-9e05-970f9f62849d', name: 'MLB', icon: faBaseball,
        prices: { monthly: 'price_1RrpV2RxsfrFUxOBztHI8Txz', quarterly: 'price_1RrpVKRxsfrFUxOBaPFvQgHs', annual: 'price_1RrpVTRxsfrFUxOB7TNIUac5' }
    },
    { 
        id: '2ff62ab9-bb50-4d71-a723-a73fea2b8f3a', name: 'NFL', icon: faFootball,
        prices: { monthly: 'price_1RrpUHRxsfrFUxOBO2k5IZPr', quarterly: 'price_1RrpUaRxsfrFUxOBVCy3kqRb', annual: 'price_1RrpUmRxsfrFUxOBhZtXtdxP' }
    }
];

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

export const SubscriptionView = () => {
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [selectedSports, setSelectedSports] = useState(new Set());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const { subscription } = useSubscription();
    const ownedSportIds = new Set(subscription.sportsAccess || []);

    const toggleSportSelection = (sportId) => {
        const newSelection = new Set(selectedSports);
        if (newSelection.has(sportId)) {
            newSelection.delete(sportId);
        } else {
            newSelection.add(sportId);
        }
        setSelectedSports(newSelection);
    };

    // --- UPDATED SUMMARY LOGIC ---
    // Correctly calculates bundle discounts for both new and existing customers.
    const summary = useMemo(() => {
        const isExistingSubscriber = subscription.status === 'active';
        const count = isExistingSubscriber ? selectedSports.size : ownedSportIds.size + selectedSports.size;

        if (count === 0) return null;

        const basePrices = { monthly: 35.00, quarterly: 89.25, annual: 210.00 };
        const bundlePrices = {
            monthly: { 1: 35.00, 2: 60.00, 3: 69.00, 4: 85.00 },
            quarterly: { 1: 89.25, 2: 144.00, 3: 155.25, 4: 178.50 },
            annual: { 1: 210.00, 2: 360.00, 3: 414.00, 4: 459.00 }
        };
        
        const cartCount = selectedSports.size;
        const undiscountedPrice = basePrices[billingCycle] * cartCount;
        const finalPrice = bundlePrices[billingCycle][cartCount] || 0;
        const totalDiscount = undiscountedPrice - finalPrice;
        
        let planName = '';
        if (isExistingSubscriber) {
            planName = 'Adicionar Esporte(s)';
        } else {
            if (count === 1) planName = 'Plano Foco';
            else if (count >= 2 && count < 4) planName = 'Plano Estrategista';
            else if (count >= 4) planName = 'Plano All-Pro';
        }
        
        const billingTextMap = { monthly: 'por mês', quarterly: 'por trimestre', annual: 'por ano' };
        
        return { planName, count: cartCount, finalPrice, undiscountedPrice, totalDiscount, billingText: billingTextMap[billingCycle] };
    }, [selectedSports, billingCycle, subscription.status, ownedSportIds]);

    // --- UPDATED CHECKOUT HANDLER ---
    // Now calls the correct backend function with the correct data.
    const handleCheckout = async () => {
        setError('');
        setSuccessMessage('');
        setLoading(true);

        if (selectedSports.size === 0) {
            setError("Por favor, selecione pelo menos um esporte.");
            setLoading(false);
            return;
        }

        try {
            const { data: { session }, error: sessionError } = await supabase.auth.refreshSession();
            if (sessionError) throw sessionError;
            if (!session) throw new Error("Usuário não autenticado. Por favor, faça login novamente.");

            const isExistingSubscriber = subscription.status === 'active';
            const newSportIds = Array.from(selectedSports);

            if (isExistingSubscriber) {
                // --- FLOW FOR EXISTING SUBSCRIBERS ---
                // Calls 'add-sport-to-subscription' ONCE with an array of new sports.
                const { error: addOnError } = await supabase.functions.invoke('add-sport-to-subscription', {
                    headers: { 'Authorization': `Bearer ${session.access_token}` },
                    body: { sportIds: newSportIds, billingCycle: billingCycle },
                });
                if (addOnError) throw addOnError;

                setSuccessMessage("Esporte(s) adicionado(s) com sucesso! A sua página irá atualizar em breve.");
                setTimeout(() => window.location.reload(), 3000);

            } else {
                // --- FLOW FOR NEW USERS ---
                // Combines owned (trial) and selected sports for the initial bundle purchase.
                const finalSportIds = Array.from(new Set([...ownedSportIds, ...newSportIds]));
                
                const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                    headers: { 'Authorization': `Bearer ${session.access_token}` },
                    body: { sportIds: finalSportIds, billingCycle: billingCycle },
                });

                if (error) throw error;

                if (data.sessionId) {
                    const stripe = await stripePromise;
                    const result = await stripe.redirectToCheckout({ sessionId: data.sessionId });
                    if (result.error) setError(result.error.message);
                } else {
                    throw new Error("Resposta inesperada do servidor.");
                }
            }
        } catch (error) {
            console.error("Checkout Error:", error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 text-slate-200">
            {/* The rest of your JSX remains the same */}
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-white">Monte seu plano com total flexibilidade</h2>
                <p className="text-slate-400 mt-2 max-w-2xl mx-auto">Escolha os esportes que você ama e pague apenas pelo que usar.</p>
            </div>

            <div className="w-full max-w-5xl bg-slate-900/70 rounded-xl shadow-2xl p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <div>
                        <h3 className="text-lg font-semibold text-white mb-2">1. Escolha o ciclo de pagamento</h3>
                        <div className="bg-slate-800 rounded-full p-1 flex items-center space-x-1 w-full sm:w-auto">
                            <button onClick={() => setBillingCycle('monthly')} className={`font-semibold py-2 px-4 sm:px-6 rounded-full w-1/3 transition-colors ${billingCycle === 'monthly' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}>Mensal</button>
                            <button onClick={() => setBillingCycle('quarterly')} className={`font-semibold py-2 px-4 sm:px-6 rounded-full w-1/3 transition-colors ${billingCycle === 'quarterly' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}>Trimestral</button>
                            <button onClick={() => setBillingCycle('annual')} className={`font-semibold py-2 px-4 sm:px-6 rounded-full w-1/3 transition-colors ${billingCycle === 'annual' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}>Anual</button>
                        </div>
                    </div>

                    <div className="mt-8">
                        <h3 className="text-lg font-semibold text-white mb-3">2. Selecione os esportes</h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {sportsData.map(sport => {
                                const isOwned = ownedSportIds.has(sport.id);
                                const isSelected = selectedSports.has(sport.id);
                                const cardClasses = isOwned ? 'border-green-500 bg-slate-700/50 opacity-60 cursor-not-allowed' : isSelected ? 'border-sky-400 bg-sky-900/20 cursor-pointer' : 'border-slate-700 hover:border-slate-500 cursor-pointer';
                                const iconClasses = isOwned ? 'text-green-400' : isSelected ? 'text-sky-400' : 'text-slate-400';

                                return (
                                    <div 
                                        key={sport.id}
                                        onClick={() => !isOwned && toggleSportSelection(sport.id)} 
                                        className={`relative sport-card bg-slate-800 rounded-lg p-4 text-center flex flex-col items-center justify-center border-2 transition-all ${cardClasses}`}
                                    >
                                        {isOwned && (
                                            <div className="absolute top-1 right-1 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full z-10">
                                                Adquirido
                                            </div>
                                        )}
                                        <FontAwesomeIcon icon={sport.icon} className={`text-3xl mb-2 ${iconClasses}`} />
                                        <span className="font-semibold text-sm text-white">{sport.name}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="bg-slate-800 rounded-xl p-6 flex flex-col h-full">
                    <h3 className="text-xl font-bold text-white mb-4">Resumo do seu Plano</h3>
                    {!summary ? (
                        <div className="text-center text-slate-400 my-auto">
                            <i className="fa-regular fa-hand-pointer text-4xl mb-4"></i>
                            <p>Selecione um ou mais esportes para ver os detalhes do seu plano.</p>
                        </div>
                    ) : (
                        <div className="flex-grow flex flex-col">
                            <div className="flex-grow space-y-4">
                                <div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-300">Plano</span>
                                        <span className="font-semibold text-white">{summary.planName}</span>
                                    </div>
                                    <p className="text-xs text-slate-400">{summary.count} novo(s) esporte(s) selecionado(s)</p>
                                </div>
                                <div className="border-t border-slate-700 my-2"></div>
                                {summary.totalDiscount > 0.01 && (
                                    <div>
                                        <div className="flex justify-between items-center text-slate-400">
                                            <span>Subtotal</span>
                                            <span className="line-through">R$ {summary.undiscountedPrice.toFixed(2).replace('.', ',')}</span>
                                        </div>
                                        <div className="flex justify-between items-start text-green-400 font-semibold">
                                            <span>Desconto do Pacote</span>
                                            <span>- R$ {summary.totalDiscount.toFixed(2).replace('.', ',')}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="border-t border-slate-700 pt-4 mt-4">
                                <div className="flex justify-between items-baseline mb-4">
                                    <span className="text-lg text-white">Total</span>
                                    <div className="text-right">
                                        <span className="text-3xl font-bold text-sky-400">R$ {summary.finalPrice.toFixed(2).replace('.', ',')}</span>
                                        <span className="text-slate-400 text-sm block">{summary.billingText}</span>
                                    </div>
                                </div>
                                <button onClick={handleCheckout} disabled={loading} className="w-full bg-sky-500 text-white font-bold py-3 px-6 rounded-lg text-center hover:bg-sky-600 transition-colors shadow-lg disabled:opacity-50">
                                    {loading ? 'Aguarde...' : 'Assinar Agora'}
                                </button>
                                {error && <p className="text-red-500 text-sm text-center mt-2">{error}</p>}
                                {successMessage && <p className="text-green-500 text-sm text-center mt-2">{successMessage}</p>}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SubscriptionView;