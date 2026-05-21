import { useState, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import {
  PROPERTY_TYPES,
  createPropertyInputSchema,
  type CreatePropertyInput,
  type Property,
  type PropertyType,
} from 'shared-types';
import { ApiError, apiFetch } from '../../lib/api';
import { DEV_OWNER_ID } from '../../lib/devOwner';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  GUEST_HOUSE: 'Guest House',
  HOTEL: 'Hotel',
  FURNISHED_APARTMENT: 'Furnished Apt',
};

export default function NewPropertyScreen() {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreatePropertyInput>({
    resolver: zodResolver(createPropertyInputSchema),
    defaultValues: {
      name: '',
      city: '',
      pricePerNightXaf: undefined as unknown as number,
      propertyType: 'GUEST_HOUSE',
      description: '',
      ownerId: DEV_OWNER_ID,
    },
  });

  const onSubmit = async (data: CreatePropertyInput) => {
    setFormError(null);
    try {
      const created = await apiFetch<Property>('/api/properties', {
        method: 'POST',
        body: data,
      });
      router.push({
        pathname: '/properties/[id]',
        params: { id: created.id, property: JSON.stringify(created) },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        const fields = err.body.error.fields;
        if (fields && Object.keys(fields).length > 0) {
          for (const [k, msg] of Object.entries(fields)) {
            setError(k as keyof CreatePropertyInput, { message: msg });
          }
        } else {
          setFormError(err.body.error.message);
        }
      } else {
        setFormError('Could not reach server. Try again.');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-white"
    >
      <ScrollView contentContainerClassName="p-6 gap-4">
        <Text className="text-2xl font-bold mb-2">List a property</Text>

        {formError && (
          <View className="bg-red-50 border border-red-200 rounded p-3">
            <Text className="text-red-700">{formError}</Text>
          </View>
        )}

        <Field label="Name" error={errors.name?.message}>
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                className="border border-gray-300 rounded px-3 py-2"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Sunrise Guest House"
              />
            )}
          />
        </Field>

        <Field label="City" error={errors.city?.message}>
          <Controller
            control={control}
            name="city"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                className="border border-gray-300 rounded px-3 py-2"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Douala"
                autoCapitalize="words"
              />
            )}
          />
        </Field>

        <Field
          label="Price per night (XAF)"
          error={errors.pricePerNightXaf?.message}
        >
          <Controller
            control={control}
            name="pricePerNightXaf"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                className="border border-gray-300 rounded px-3 py-2"
                value={
                  value === undefined || Number.isNaN(value) ? '' : String(value)
                }
                onChangeText={(t) => {
                  const digits = t.replace(/\D/g, '');
                  onChange(digits === '' ? undefined : parseInt(digits, 10));
                }}
                onBlur={onBlur}
                keyboardType="number-pad"
                placeholder="25000"
              />
            )}
          />
        </Field>

        <Field label="Property type" error={errors.propertyType?.message}>
          <Controller
            control={control}
            name="propertyType"
            render={({ field: { onChange, value } }) => (
              <View className="flex-row gap-2">
                {PROPERTY_TYPES.map((t) => (
                  <Pressable
                    key={t}
                    onPress={() => onChange(t)}
                    className={`flex-1 border rounded px-2 py-2 items-center ${
                      value === t
                        ? 'bg-blue-600 border-blue-600'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    <Text
                      className={value === t ? 'text-white' : 'text-gray-800'}
                    >
                      {PROPERTY_TYPE_LABELS[t]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          />
        </Field>

        <Field label="Description" error={errors.description?.message}>
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                className="border border-gray-300 rounded px-3 py-2 h-32"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                textAlignVertical="top"
                placeholder="Quiet 6-room villa near Bonanjo..."
              />
            )}
          />
        </Field>

        <Pressable
          disabled={isSubmitting}
          onPress={handleSubmit(onSubmit)}
          className={`rounded items-center py-3 mt-2 ${
            isSubmitting ? 'bg-blue-300' : 'bg-blue-600'
          }`}
        >
          <Text className="text-white font-semibold">
            {isSubmitting ? 'Submitting...' : 'Submit'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-1">
      <Text className="text-sm font-medium text-gray-700">{label}</Text>
      {children}
      {error && <Text className="text-sm text-red-600">{error}</Text>}
    </View>
  );
}
