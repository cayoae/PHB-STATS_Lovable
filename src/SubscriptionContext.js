// src/SubscriptionContext.js
import React, { createContext, useContext, useState } from 'react';

// Create a context to hold subscription data
const SubscriptionContext = createContext();

// Create a custom hook to make it easy for other components to access the subscription data
export const useSubscription = () => {
    const context = useContext(SubscriptionContext);
    if (context === undefined) {
        throw new Error('useSubscription must be used within a SubscriptionProvider');
    }
    return context;
};

// Create the Provider component. This component will wrap our entire application.
// It holds the state and provides it to all children.
export const SubscriptionProvider = ({ children }) => {
    const [subscription, setSubscription] = useState({
        // The status of the subscription (e.g., 'trialing', 'active', 'canceled')
        status: null,
        // A list of sports the user has paid access to
        sportsAccess: [],
        // A loading state to know when we are fetching the subscription info
        loading: true,
    });

    const value = {
        subscription,
        setSubscription,
    };

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
        </SubscriptionContext.Provider>
    );
};
