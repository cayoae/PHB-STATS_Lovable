// src/views/PurchaseSuccessView.js

import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useSubscription } from '../SubscriptionContext';

export const PurchaseSuccessView = () => {
    const navigate = useNavigate();
    const { subscription } = useSubscription();
    const [status, setStatus] = useState('Finalizando sua assinatura...');
    
    // Use a ref to store the initial count of sports the user owned when they landed on this page.
    // This prevents it from changing on re-renders.
    const initialSportCount = useRef(subscription.sportsAccess.length);

    useEffect(() => {
        // This function will be called repeatedly to check for updated permissions.
        const checkForUpdatedAccess = async () => {
            console.log('Checking for updated permissions...');
            const { data: user, error: userError } = await supabase.auth.getUser();
            if (userError || !user) {
                setStatus('Erro de autenticação. Redirecionando...');
                setTimeout(() => navigate('/'), 3000);
                return;
            }

            // Get the LATEST count of sport access records directly from the database.
            const { count: newCount, error: countError } = await supabase
                .from('user_sport_access')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', user.user.id);

            if (countError) {
                console.error("Error fetching access count:", countError);
                return; // Try again on the next interval
            }

            console.log(`Initial sport count: ${initialSportCount.current}, New count: ${newCount}`);
            
            // If the new count is greater, the webhook has succeeded.
            if (newCount > initialSportCount.current) {
                setStatus('Acesso concedido! Redirecionando para o painel...');
                clearInterval(pollingInterval); // Stop polling
                clearTimeout(timeout); // Cancel the timeout
                navigate('/wnba'); // Redirect to the main dashboard
            }
        };

        // Start polling the database every 2 seconds.
        const pollingInterval = setInterval(checkForUpdatedAccess, 2000);

        // Set a timeout to stop polling after 30 seconds if nothing happens.
        const timeout = setTimeout(() => {
            clearInterval(pollingInterval);
            setStatus('Ocorreu um atraso no processamento. Por favor, atualize a página ou verifique seus esportes em alguns minutos.');
        }, 30000); // 30 seconds

        // Cleanup function to stop polling if the user navigates away.
        return () => {
            clearInterval(pollingInterval);
            clearTimeout(timeout);
        };
    }, [navigate]);

    return (
        <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-white text-center p-4">
            <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-sky-500 mb-8"></div>
            <h1 className="text-3xl font-bold mb-2">Processando...</h1>
            <p className="text-slate-400 max-w-md">{status}</p>
        </div>
    );
};

export default PurchaseSuccessView;