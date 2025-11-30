
import React, { useState, useEffect, useRef } from 'react';
import { CoinRate, PaymentMethod, User } from '../types';
import { supabaseService } from '../services/supabaseService';
import { XIcon, CheckIcon, PaperClipIcon } from './icons/Icons';

export const SubscriptionModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onPurchaseSuccess: (coinsAdded: number) => void;
  user: User;
}> = ({ isOpen, onClose, onPurchaseSuccess, user }) => {
    const [rates, setRates] = useState<CoinRate[]>([]);
    const [methods, setMethods] = useState<PaymentMethod[]>([]);
    const [selectedRate, setSelectedRate] = useState<CoinRate | null>(null);
    const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
    const [proofFile, setProofFile] = useState<File | null>(null);
    const [proofPreview, setProofPreview] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            supabaseService.getCoinRates().then(setRates);
            supabaseService.getPaymentMethods().then(methods => {
                setMethods(methods.filter(m => m.enabled));
            });
            // Reset state
            setSelectedRate(null);
            setSelectedMethodId(null);
            setProofFile(null);
            setProofPreview(null);
            setIsSubmitting(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSelectRate = (rate: CoinRate) => {
        setSelectedRate(rate);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setProofFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setProofPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmitPayment = async () => {
        if (selectedRate && selectedMethodId && proofFile) {
            setIsSubmitting(true);
            try {
                const method = methods.find(m => m.id === selectedMethodId);
                await supabaseService.submitPaymentRequest({
                    userId: user.id,
                    userName: user.name,
                    userEmail: user.email,
                    amount: selectedRate.price,
                    plan: selectedRate.plan,
                    paymentMethod: method?.name || 'Unknown',
                    proofFile: proofFile
                });
                
                alert('Payment proof submitted successfully! Your coins will be added after admin approval.');
                onClose();
            } catch (error) {
                console.error("Payment submission failed:", error);
                alert('Failed to submit payment. Please try again.');
            } finally {
                setIsSubmitting(false);
            }
        }
    };
    
    const selectedMethod = methods.find(m => m.id === selectedMethodId);
    
    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-4 border-b flex justify-between items-center flex-shrink-0">
                    <h3 className="text-lg font-semibold text-gray-800">Get More Coins</h3>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><XIcon className="w-5 h-5 text-gray-600" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-6">
                    {!selectedRate ? (
                        <>
                            <h4 className="text-xl font-bold text-center mb-2">Choose a Plan</h4>
                            <p className="text-gray-600 text-center mb-6">Select a coin package that fits your needs.</p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {rates.map(rate => (
                                    <button 
                                        key={rate.id}
                                        onClick={() => handleSelectRate(rate)}
                                        className={`p-6 border rounded-lg text-left relative transition-all duration-200 hover:shadow-lg hover:scale-105 ${rate.isPopular ? 'border-purple-500 border-2' : 'border-gray-200'}`}
                                    >
                                        {rate.isPopular && <div className="absolute top-0 -translate-y-1/2 left-1/2 -translate-x-1/2 px-3 py-1 bg-purple-500 text-white text-xs font-semibold rounded-full">Best Value</div>}
                                        <p className="text-xl font-bold text-gray-900">{rate.name}</p>
                                        <p className="text-3xl font-extrabold my-3">{rate.coins.toLocaleString()} <span className="text-lg font-medium text-gray-500">Coins</span></p>
                                        <p className="text-lg font-semibold text-gray-800">${rate.price}</p>
                                        <p className="text-sm text-gray-500 mt-2">{rate.description}</p>
                                    </button>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="border-r border-gray-100 pr-4">
                                <button onClick={() => setSelectedRate(null)} className="mb-4 text-sm text-purple-600 hover:underline flex items-center">← Change plan</button>
                                
                                <h4 className="text-xl font-bold mb-4">Order Summary</h4>
                                <div className="bg-gray-50 p-4 rounded-lg border mb-6">
                                    <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                                        <p className="font-semibold text-gray-800">{selectedRate.name}</p>
                                        <p className="font-bold text-lg">{selectedRate.coins.toLocaleString()} Coins</p>
                                    </div>
                                    <div className="flex justify-between items-center pt-3">
                                        <p className="text-gray-600">Total Price</p>
                                        <p className="text-2xl font-bold text-purple-600">${selectedRate.price}</p>
                                    </div>
                                </div>
                                
                                <h4 className="text-md font-bold mb-2 text-gray-700">1. Select Payment Method</h4>
                                <div className="space-y-2">
                                    {methods.map(method => (
                                        <label 
                                            key={method.id} 
                                            className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${selectedMethodId === method.id ? 'border-purple-600 bg-purple-50' : 'border-gray-200 hover:bg-gray-50'}`}
                                        >
                                            <input 
                                                type="radio" 
                                                name="paymentMethod" 
                                                checked={selectedMethodId === method.id}
                                                onChange={() => setSelectedMethodId(method.id)}
                                                className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300"
                                            />
                                            <span className="ml-3 font-medium text-gray-900 capitalize">{method.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="pl-2">
                                {selectedMethod ? (
                                    <>
                                        <h4 className="text-md font-bold mb-2 text-gray-700">2. Payment Details</h4>
                                        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6 text-sm">
                                            <p className="font-semibold text-gray-800 mb-1">Please send <span className="text-black text-lg">${selectedRate.price}</span> to:</p>
                                            <p className="whitespace-pre-wrap text-gray-700 font-mono mb-3">{selectedMethod.details}</p>
                                            {selectedMethod.qrCodeUrl && (
                                                <div className="mt-2 p-2 bg-white inline-block rounded border border-gray-200">
                                                    <img src={selectedMethod.qrCodeUrl} alt="QR Code" className="w-32 h-32 object-contain"/>
                                                </div>
                                            )}
                                            <p className="mt-2 text-xs text-yellow-800">Note: Use the details above to make the transfer.</p>
                                        </div>

                                        <h4 className="text-md font-bold mb-2 text-gray-700">3. Upload Proof</h4>
                                        <div className="space-y-4">
                                            <div 
                                                className="border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors"
                                                onClick={() => fileInputRef.current?.click()}
                                            >
                                                {proofPreview ? (
                                                    <div className="relative w-full">
                                                        <img src={proofPreview} alt="Proof Preview" className="max-h-48 mx-auto rounded shadow-sm" />
                                                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 rounded transition-opacity">
                                                            <p className="text-white font-semibold">Change Image</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <PaperClipIcon className="w-10 h-10 text-gray-400 mb-2" />
                                                        <p className="text-sm text-gray-600 font-medium">Click to upload screenshot</p>
                                                        <p className="text-xs text-gray-400">JPG, PNG allowed</p>
                                                    </>
                                                )}
                                                <input 
                                                    type="file" 
                                                    ref={fileInputRef} 
                                                    onChange={handleFileChange} 
                                                    accept="image/*" 
                                                    className="hidden" 
                                                />
                                            </div>
                                            
                                            <button 
                                                onClick={handleSubmitPayment} 
                                                disabled={!proofFile || isSubmitting}
                                                className={`w-full py-3 text-white font-semibold rounded-md shadow-md transition-all ${
                                                    !proofFile || isSubmitting 
                                                    ? 'bg-gray-300 cursor-not-allowed' 
                                                    : 'bg-green-600 hover:bg-green-700 transform hover:scale-[1.02]'
                                                }`}
                                            >
                                                {isSubmitting ? 'Submitting...' : 'Submit Payment for Verification'}
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 p-8">
                                        <p>Select a payment method on the left to view details and upload proof.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
