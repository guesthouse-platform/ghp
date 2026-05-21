import { Link, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import type { Property } from 'shared-types';

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  GUEST_HOUSE: 'Guest House',
  HOTEL: 'Hotel',
  FURNISHED_APARTMENT: 'Furnished Apartment',
};

export default function PropertyDetailsScreen() {
  const { id, property: propertyJson } = useLocalSearchParams<{
    id: string;
    property?: string;
  }>();

  let property: Property | null = null;
  if (propertyJson) {
    try {
      property = JSON.parse(propertyJson) as Property;
    } catch {
      property = null;
    }
  }

  return (
    <ScrollView contentContainerClassName="p-6 gap-3 bg-white" className="flex-1">
      <Text className="text-2xl font-bold">Property created</Text>
      <Text className="text-xs text-gray-500">id: {id}</Text>

      {property ? (
        <View className="gap-3 mt-2">
          <Row label="Name" value={property.name} />
          <Row label="City" value={property.city} />
          <Row
            label="Price / night"
            value={`${property.pricePerNightXaf.toLocaleString('en-US')} XAF`}
          />
          <Row
            label="Type"
            value={
              PROPERTY_TYPE_LABELS[property.propertyType] ?? property.propertyType
            }
          />
          <View className="gap-1">
            <Text className="text-sm font-medium text-gray-700">Description</Text>
            <Text className="text-gray-800">{property.description}</Text>
          </View>
        </View>
      ) : (
        <Text className="text-gray-600 mt-2">
          (Property details not provided. A future change will fetch them from the
          server.)
        </Text>
      )}

      <Link
        href="/properties/new"
        className="mt-6 text-center text-blue-600 underline"
      >
        List another
      </Link>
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
