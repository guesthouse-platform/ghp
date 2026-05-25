import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Link, router } from 'expo-router';
import type { Property, PropertyType } from 'shared-types';
import { apiFetch } from '../lib/api';
import { formatXaf } from '../lib/formatPrice';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  GUEST_HOUSE: 'Guest House',
  HOTEL: 'Hotel',
  FURNISHED_APARTMENT: 'Furnished Apt',
};

type FetchState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ok'; data: Property[] };

export default function Home() {
  const [state, setState] = useState<FetchState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const data = await apiFetch<Property[]>('/api/properties');
      setState({ status: 'ok', data });
    } catch {
      setState({
        status: 'error',
        message: 'Could not load properties. Check your connection.',
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center justify-between px-6 pt-12 pb-3 border-b border-gray-200">
        <View>
          <Text className="text-2xl font-bold">CommuneHub</Text>
          <Text className="text-xs text-gray-500">Phase 1 — Cameroon</Text>
        </View>
        <Link
          href="/properties/new"
          className="bg-blue-600 text-white font-semibold rounded px-3 py-2"
        >
          List a property
        </Link>
      </View>

      {state.status === 'loading' && (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      )}

      {state.status === 'error' && (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <Text className="text-red-700 text-center">{state.message}</Text>
          <Pressable
            onPress={load}
            className="bg-blue-600 rounded px-4 py-2"
          >
            <Text className="text-white font-semibold">Retry</Text>
          </Pressable>
        </View>
      )}

      {state.status === 'ok' && state.data.length === 0 && (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <Text className="text-gray-600 text-center">No properties yet.</Text>
          <Link
            href="/properties/new"
            className="bg-blue-600 text-white font-semibold rounded px-4 py-2"
          >
            List the first one
          </Link>
        </View>
      )}

      {state.status === 'ok' && state.data.length > 0 && (
        <FlatList
          data={state.data}
          keyExtractor={(p) => p.id}
          contentContainerClassName="px-6 py-4"
          ItemSeparatorComponent={() => <View className="h-3" />}
          renderItem={({ item }) => (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/properties/[id]',
                  params: { id: item.id },
                })
              }
              className="border border-gray-200 rounded p-4 bg-white active:bg-gray-50"
            >
              <View className="flex-row justify-between items-start">
                <Text className="text-lg font-semibold flex-1 pr-2">
                  {item.name}
                </Text>
                <Text className="text-xs text-gray-500">
                  {PROPERTY_TYPE_LABELS[item.propertyType] ?? item.propertyType}
                </Text>
              </View>
              <Text className="text-gray-600 mt-1">{item.city}</Text>
              <Text className="text-gray-900 font-medium mt-2">
                {formatXaf(item.pricePerNightXaf)}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
