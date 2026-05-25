import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { Property, PropertyType } from 'shared-types';
import { ApiError, apiFetch } from '../../lib/api';
import { formatXaf } from '../../lib/formatPrice';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  GUEST_HOUSE: 'Guest House',
  HOTEL: 'Hotel',
  FURNISHED_APARTMENT: 'Furnished Apartment',
};

type FetchState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; message: string }
  | { status: 'ok'; data: Property };

export default function PropertyDetailsScreen() {
  const { id, created } = useLocalSearchParams<{
    id: string;
    created?: string;
  }>();

  const [state, setState] = useState<FetchState>({ status: 'loading' });
  const [showCreatedBanner, setShowCreatedBanner] = useState(created === '1');

  const load = useCallback(async () => {
    if (!id) return;
    setState({ status: 'loading' });
    try {
      const data = await apiFetch<Property>(`/api/properties/${id}`);
      setState({ status: 'ok', data });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setState({ status: 'notFound' });
      } else {
        setState({
          status: 'error',
          message: 'Could not load property. Check your connection.',
        });
      }
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator />
      </View>
    );
  }

  if (state.status === 'notFound') {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-6 bg-white">
        <Text className="text-lg font-semibold">Property not found</Text>
        <Text className="text-gray-600 text-center">
          This listing may have been removed.
        </Text>
        <Pressable
          onPress={() => router.replace('/')}
          className="bg-blue-600 rounded px-4 py-2"
        >
          <Text className="text-white font-semibold">Back to listings</Text>
        </Pressable>
      </View>
    );
  }

  if (state.status === 'error') {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-6 bg-white">
        <Text className="text-red-700 text-center">{state.message}</Text>
        <Pressable onPress={load} className="bg-blue-600 rounded px-4 py-2">
          <Text className="text-white font-semibold">Retry</Text>
        </Pressable>
      </View>
    );
  }

  const property = state.data;

  return (
    <ScrollView contentContainerClassName="p-6 gap-3" className="flex-1 bg-white">
      {showCreatedBanner && (
        <View className="flex-row items-center justify-between bg-green-50 border border-green-200 rounded p-3">
          <Text className="text-green-800 flex-1 pr-3">
            Property listed successfully.
          </Text>
          <Pressable onPress={() => setShowCreatedBanner(false)}>
            <Text className="text-green-700 font-semibold">Dismiss</Text>
          </Pressable>
        </View>
      )}

      <Text className="text-2xl font-bold">{property.name}</Text>
      <Text className="text-xs text-gray-500">id: {property.id}</Text>

      <View className="gap-3 mt-2">
        <Row label="City" value={property.city} />
        <Row
          label="Type"
          value={
            PROPERTY_TYPE_LABELS[property.propertyType] ?? property.propertyType
          }
        />
        <Row
          label="Price / night"
          value={formatXaf(property.pricePerNightXaf)}
        />
        <View className="gap-1">
          <Text className="text-sm font-medium text-gray-700">Description</Text>
          <Text className="text-gray-800">{property.description}</Text>
        </View>
        <Row
          label="Listed on"
          value={new Date(property.createdAt).toLocaleDateString()}
        />
      </View>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-gray-700">{label}</Text>
      <Text className="text-gray-900">{value}</Text>
    </View>
  );
}
