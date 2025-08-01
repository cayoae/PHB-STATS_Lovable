// src/views/SubscriptionView.js
import React, { useState, useMemo } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBasketball, faBaseball, faFootball, faFutbol } from '@fortawesome/free-solid-svg-icons';
import { loadStripe } from '@stripe/stripe-js';
import { supabase } from '../supabaseClient';

// --- CORRECTED DATA: Using the real sport_id UUIDs from your database ---
const sportsData = [
    { id: '1d0a9601-859b-4f9d-941b-bc0f3f1839ce', name: 'Basketball', icon: faBasketball, key: 'basketball' },
    { id: 'ae3b5f31-df39-4228-9e05-970f9f62849d', name: 'MLB', icon: faBaseball, key: 'mlb' },
    { id: '2ff62ab9-bb50-4d71-a723-a73fea2b8f3a', name: 'NFL', icon: faFootball, key: 'nfl' },
    { id: '6520f2f9-0af2-4864-9415-0f8b010678e1', name: 'Soccer', icon: faFutbol, key: 'soccer' }
];

// --- TODO: Replace these placeholder IDs with your actual Stripe Price IDs ---
// You can find these in your Stripe Dashboard under Products > (Your Product) > Pricing.
const priceIdMap = {
    monthly: {
        1: 'price_1Rr43lRxsfrFUxOBtcPwuaWY', // 1 Sport Plan - Monthly
        2: 'price_1Rr45rRxsfrFUxOB02kgSpii', // 2 Sports Plan - Monthly
        3: 'price_1Rr478RxsfrFUxOBjccy8ayq', // 3 Sports Plan - Monthly
        4: 'price_1Rr485RxsfrFUxOBILPvyyZG', // 4 Sports Plan - Monthly
    },
    quarterly: {
        1: 'price_1Rr44ARxsfrFUxOBjDsESZo4', // 1 Sport Plan - Quarterly
        2: 'price_1Rr46DRxsfrFUxOB8MnQJL3p', // 2 Sports Plan - Quarterly
        3: 'price_1Rr47YRxsfrFUxOBdvG2I6K1', // 3 Sports Plan - Quarterly
        4: 'price_1Rr48ORxsfrFUxOB6HHgg3oB', // 4 Sports Plan - Quarterly
    },
    annual: {
        1: 'price_1Rr450RxsfrFUxOBkD43aZ6F', // 1 Sport Plan - Annual
        2: 'price_1Rr46TRxsfrFUxOBcvW77sdq', // 2 Sports Plan - Annual
        3: 'price_1Rr47lRxsfrFUxOBpykMOV8z', // 3 Sports Plan - Annual
        4: 'price_1Rr48iRxsfrFUxOB7zukuqBG', // 4 Sports Plan - Annual
    }
};
// --------------------------------------------------------------------------

// Load the Stripe instance
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

export const SubscriptionView = () => {
    const [billingCycle, setBillingCycle] = useState('monthly');
    const [selectedSports, setSelectedSports] = useState(new Set());
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const toggleSportSelection = (sportId) => {
        const newSelection = new Set(selectedSports);
        if (newSelection.has(sportId)) {
            newSelection.delete(sportId);
        } else {
            newSelection.add(sportId);
        }
        setSelectedSports(newSelection);
    };

    const summary = useMemo(() => {
        // This logic is the same as before
        const pricing = {
            monthly:   { 1: 35.00, 2: 60.00, 3: 69.00, 4: 85.00 },
            quarterly: { 1: 89.25, 2: 144.00, 3: 155.25, 4: 178.50 },
            annual:    { 1: 210.00, 2: 360.00, 3: 414.00, 4: 459.00 }
        };
        const count = selectedSports.size;
        if (count === 0) return null;
        let planName = '';
        if (count === 1) planName = 'Plano Foco';
        else if (count >= 2 && count < 4) planName = 'Plano Estrategista';
        else if (count === 4) planName = 'Plano All-Pro';
        const finalPrice = pricing[billingCycle][count] || 0;
        let undiscountedPrice = 0;
        let billingText = '';
        if (billingCycle === 'monthly') { undiscountedPrice = pricing.monthly[1] * count; billingText = 'por mês'; } 
        else if (billingCycle === 'quarterly') { undiscountedPrice = pricing.monthly[1] * count * 3; billingText = 'por trimestre'; } 
        else if (billingCycle === 'annual') { undiscountedPrice = pricing.monthly[1] * count * 12; billingText = 'por ano'; }
        const totalDiscount = undiscountedPrice - finalPrice;
        const discountPercentage = totalDiscount > 0 ? (totalDiscount / undiscountedPrice) * 100 : 0;
        return { planName, count, finalPrice, undiscountedPrice, totalDiscount, discountPercentage, billingText };
    }, [selectedSports, billingCycle]);

    // --- UPDATED: Handle Checkout Function ---
    const handleCheckout = async () => {
        setError('');
        setLoading(true);

        if (selectedSports.size === 0) {
            setError("Por favor, selecione pelo menos um esporte.");
            setLoading(false);
            return;
        }

        try {
            const priceId = priceIdMap[billingCycle][selectedSports.size];
            if (!priceId || priceId.includes('...')) {
                throw new Error("Plano de preços não configurado. Por favor, adicione os Price IDs de seu Stripe Dashboard.");
            }

            // Explicitly get the user's session token to ensure it's sent.
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                throw new Error("Usuário não autenticado. Por favor, faça login novamente.");
            }

            // Call our secure Edge Function with the authorization header set
            const { data, error } = await supabase.functions.invoke('create-checkout-session', {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: { 
                    priceIds: [priceId],
                    sportIds: Array.from(selectedSports)
                },
            });

            if (error) throw error;

            const stripe = await stripePromise;
            const result = await stripe.redirectToCheckout({ sessionId: data.sessionId });

            if (result.error) {
                setError(result.error.message);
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
                            {sportsData.map(sport => (
                                <div key={sport.key} onClick={() => toggleSportSelection(sport.id)} className={`sport-card bg-slate-800 rounded-lg p-4 text-center flex flex-col items-center justify-center border-2 transition-all cursor-pointer ${selectedSports.has(sport.id) ? 'border-sky-400 bg-sky-900/20' : 'border-slate-700 hover:border-slate-500'}`}>
                                    <FontAwesomeIcon icon={sport.icon} className={`text-3xl mb-2 ${selectedSports.has(sport.id) ? 'text-sky-400' : 'text-slate-400'}`} />
                                    <span className="font-semibold text-sm text-white">{sport.name}</span>
                                </div>
                            ))}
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
                                    <p className="text-xs text-slate-400">{summary.count} pacote{summary.count > 1 ? 's' : ''} de esporte{summary.count > 1 ? 's' : ''}</p>
                                </div>
                                <div className="border-t border-slate-700 my-2"></div>
                                {summary.totalDiscount > 0.01 && (
                                    <div>
                                        <div className="flex justify-between items-center text-slate-400">
                                            <span>Preço Original</span>
                                            <span className="line-through">R$ {summary.undiscountedPrice.toFixed(2).replace('.', ',')}</span>
                                        </div>
                                        <div className="flex justify-between items-start text-green-400 font-semibold">
                                            <span>Você economiza</span>
                                            <div className="text-right">
                                                <span>R$ {summary.totalDiscount.toFixed(2).replace('.', ',')}</span>
                                                <span className="text-xs block font-normal">({Math.round(summary.discountPercentage)}% de desconto)</span>
                                            </div>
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
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
