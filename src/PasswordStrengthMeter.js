// src/PasswordStrengthMeter.js
import React from 'react';

// This component analyzes a password and provides visual feedback on its strength.
export const PasswordStrengthMeter = ({ password }) => {
    const getStrength = (password) => {
        let score = 0;
        if (!password) return score;

        // Add points for length
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;

        // Add points for character types
        if (/[a-z]/.test(password)) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^a-zA-Z0-9]/.test(password)) score++; // Special characters

        return Math.min(score, 5); // Cap the score at 5
    };

    const strength = getStrength(password);

    // Don't render the meter if there's no password
    if (!password) return null;

    const strengthLabels = ['Muito Fraca', 'Fraca', 'Razoável', 'Forte', 'Muito Forte'];
    const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];

    return (
        <div className="mt-2">
            <div className="w-full bg-gray-700 rounded-full h-2.5">
                <div
                    className={`${strengthColors[strength - 1]} h-2.5 rounded-full transition-all duration-300`}
                    style={{ width: `${(strength / 5) * 100}%` }}
                ></div>
            </div>
            <p className="text-right text-sm mt-1 text-gray-400">
                Força: <span className="font-semibold">{strengthLabels[strength - 1]}</span>
            </p>
        </div>
    );
};
