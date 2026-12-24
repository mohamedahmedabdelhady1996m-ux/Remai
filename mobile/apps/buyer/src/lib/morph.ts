import { router } from 'expo-router';

export const openProduct = (id: string, _from?: unknown) => router.push(`/product/${id}`);
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
