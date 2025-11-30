
import React, { useEffect, useRef, useState } from 'react';
import { supabaseService } from '../services/supabaseService';
import { AdvertisementConfig, AdLocation } from '../types';

export const AdDisplay: React.FC<{ location?: AdLocation }> = ({ location = 'preview-footer' }) => {
    const [adConfig, setAdConfig] = useState<AdvertisementConfig | null>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    useEffect(() => {
        let isMounted = true;
        supabaseService.getAdvertisementConfigs().then(configs => {
            if (!isMounted) return;
            // Filter enabled ads for this location
            const relevantAds = configs.filter(c => c.enabled && c.location === location);
            if (relevantAds.length > 0) {
                 // Randomly select one if multiple are defined for the same slot
                 const randomAd = relevantAds[Math.floor(Math.random() * relevantAds.length)];
                 setAdConfig(randomAd);
            } else {
                setAdConfig(null);
            }
        });
        return () => { isMounted = false; };
    }, [location]);

    useEffect(() => {
        const iframe = iframeRef.current;
        if (!adConfig || !iframe) return;
        
        const doc = iframe.contentWindow?.document;
        if (doc) {
            doc.open();
            doc.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <base target="_blank" />
                    <style>
                        body { 
                            margin: 0; 
                            padding: 0; 
                            display: flex; 
                            justify-content: center; 
                            align-items: center; 
                            height: 100vh; 
                            background-color: transparent;
                            overflow: hidden;
                            font-family: sans-serif;
                        }
                        /* Ensure images/iframes inside fit */
                        img, iframe { max-width: 100%; }
                    </style>
                </head>
                <body>
                    ${adConfig.scriptOrCode}
                </body>
                </html>
            `);
            doc.close();
        }
    }, [adConfig]);

    if (!adConfig) return null;

    // Define dimensions based on location defaults to prevent layout shifts
    let width = '100%';
    let height = '100px';

    if (location === 'preview-footer') {
        // Standard Leaderboard
        height = '90px'; 
        width = '728px'; 
    } else if (location === 'sidebar-bottom') {
        // Standard Square
        height = '250px';
        width = '300px';
    } else if (location === 'home-feed') {
        // Native/Feed
        height = '250px';
        width = '100%';
    }

    return (
        <div className={`ad-container flex justify-center items-center my-2 w-full`} data-location={location}>
            <iframe 
                ref={iframeRef}
                title={`Ad Slot ${location}`}
                style={{ width: width, height: height, border: 'none', maxWidth: '100%' }}
                scrolling="no"
                // Allow scripts and same origin (needed for some ad networks to read window size)
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-popups-to-escape-sandbox"
            />
        </div>
    );
};
