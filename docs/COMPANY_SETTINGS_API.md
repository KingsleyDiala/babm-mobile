# Company Settings API (Mobile)

Documentation for accessing company settings in the mobile app. This is a **read-only** API for displaying company information to students and instructors.

## Overview

The Company Settings API provides access to:

- Company contact information (for displaying in app)
- Company branding (logo, colors)
- Legal information (for documents/invoices)
- Social media links

## File Location

```
src/api/company-settings.api.ts
```

## Types

### CompanySettings

```typescript
export interface CompanySettings {
  id: string;

  // Basic Info
  company_name: string;
  company_email?: string | null;
  company_website?: string | null;
  company_phone_1?: string | null;
  company_phone_2?: string | null;

  // Address
  address?: string | null;
  city?: string | null;
  postcode?: string | null;
  country?: string | null;

  // Legal Info
  tax_id?: string | null;
  vat_number?: string | null;
  registration_number?: string | null;
  registration_court?: string | null;
  managing_directors?: string | null;

  // Social Media
  facebook_url?: string | null;
  instagram_url?: string | null;
  twitter_url?: string | null;
  linkedin_url?: string | null;
  youtube_url?: string | null;
  tiktok_url?: string | null;

  // Branding
  logo_file_id?: string | null;
  favicon_file_id?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  logo_file?: CompanySettingsFile | null;
  favicon_file?: CompanySettingsFile | null;

  // Banking (displayed on invoices)
  bank_name?: string | null;
  bank_iban?: string | null;
  bank_bic?: string | null;
  bank_account_holder?: string | null;

  // Timestamps
  created_at: string;
  updated_at?: string | null;
}
```

### CompanySettingsFile

```typescript
export interface CompanySettingsFile {
  id: string;
  url: string;
  original_name: string;
  size: number;
  type: string;
}
```

## API Functions

### getCompanySettings

Fetches the company settings.

```typescript
import { getCompanySettings } from "@/api/company-settings.api";

const settings = await getCompanySettings();
console.log(settings.company_name);
```

### companySettingsApi

Object-based API export:

```typescript
import { companySettingsApi } from "@/api/company-settings.api";

const settings = await companySettingsApi.get();
```

## Usage Examples

### Display Company Logo

```tsx
import { useQuery } from "@tanstack/react-query";
import { Image } from "react-native";
import { companySettingsApi } from "@/api/company-settings.api";

export function CompanyLogo() {
  const { data: settings } = useQuery({
    queryKey: ["company-settings"],
    queryFn: companySettingsApi.get,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
  });

  if (!settings?.logo_file?.url) {
    return null;
  }

  return (
    <Image
      source={{ uri: settings.logo_file.url }}
      style={{ width: 120, height: 40 }}
      resizeMode="contain"
    />
  );
}
```

### Display Contact Information

```tsx
import { useQuery } from "@tanstack/react-query";
import { View, Text, Linking, TouchableOpacity } from "react-native";
import { companySettingsApi } from "@/api/company-settings.api";

export function ContactInfo() {
  const { data: settings, isLoading } = useQuery({
    queryKey: ["company-settings"],
    queryFn: companySettingsApi.get,
  });

  if (isLoading || !settings) return null;

  const handleCall = () => {
    if (settings.company_phone_1) {
      Linking.openURL(`tel:${settings.company_phone_1}`);
    }
  };

  const handleEmail = () => {
    if (settings.company_email) {
      Linking.openURL(`mailto:${settings.company_email}`);
    }
  };

  return (
    <View>
      <Text style={{ fontWeight: "bold" }}>{settings.company_name}</Text>

      {settings.address && (
        <Text>
          {settings.address}, {settings.postcode} {settings.city}
        </Text>
      )}

      {settings.company_phone_1 && (
        <TouchableOpacity onPress={handleCall}>
          <Text style={{ color: "blue" }}>{settings.company_phone_1}</Text>
        </TouchableOpacity>
      )}

      {settings.company_email && (
        <TouchableOpacity onPress={handleEmail}>
          <Text style={{ color: "blue" }}>{settings.company_email}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
```

### Apply Company Colors (Theming)

```tsx
import { useQuery } from "@tanstack/react-query";
import { companySettingsApi } from "@/api/company-settings.api";

export function useCompanyColors() {
  const { data: settings } = useQuery({
    queryKey: ["company-settings"],
    queryFn: companySettingsApi.get,
    staleTime: Infinity, // Cache indefinitely for colors
  });

  return {
    primaryColor: settings?.primary_color || "#003D82",
    secondaryColor: settings?.secondary_color || "#00A8CC",
  };
}

// Usage
function MyButton() {
  const { primaryColor } = useCompanyColors();

  return (
    <TouchableOpacity style={{ backgroundColor: primaryColor }}>
      <Text>Click Me</Text>
    </TouchableOpacity>
  );
}
```

### Social Media Links

```tsx
import { Linking, TouchableOpacity } from "react-native";
import { Facebook, Instagram, Twitter, Linkedin, Youtube } from "lucide-react-native";
import { companySettingsApi } from "@/api/company-settings.api";

export function SocialLinks() {
  const { data: settings } = useQuery({
    queryKey: ["company-settings"],
    queryFn: companySettingsApi.get,
  });

  const socialLinks = [
    { url: settings?.facebook_url, Icon: Facebook },
    { url: settings?.instagram_url, Icon: Instagram },
    { url: settings?.twitter_url, Icon: Twitter },
    { url: settings?.linkedin_url, Icon: Linkedin },
    { url: settings?.youtube_url, Icon: Youtube },
  ].filter((item) => item.url);

  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      {socialLinks.map(({ url, Icon }) => (
        <TouchableOpacity key={url} onPress={() => Linking.openURL(url!)}>
          <Icon size={24} color="#666" />
        </TouchableOpacity>
      ))}
    </View>
  );
}
```

## Custom Hook (Optional)

Create a reusable hook for company settings:

```typescript
// src/hooks/useCompanySettings.ts
import { useQuery } from "@tanstack/react-query";
import { companySettingsApi, CompanySettings } from "@/api/company-settings.api";

export function useCompanySettings() {
  return useQuery<CompanySettings>({
    queryKey: ["company-settings"],
    queryFn: companySettingsApi.get,
    staleTime: 1000 * 60 * 30, // 30 minutes
    gcTime: 1000 * 60 * 60, // 1 hour (formerly cacheTime)
  });
}
```

## API Endpoint

The API calls the backend endpoint:

```
GET /api/v1/fahrschule/company-settings
```

**Authentication:** Required (uses JWT token from secure storage)

**Response:** `CompanySettings` object

## Caching Recommendations

Company settings change infrequently. Recommended cache settings:

| Use Case         | staleTime  | gcTime   |
| ---------------- | ---------- | -------- |
| Logo/Branding    | 1 hour     | 24 hours |
| Contact Info     | 30 minutes | 1 hour   |
| Colors (theming) | Infinity   | 24 hours |

## Error Handling

```typescript
import { useQuery } from "@tanstack/react-query";

const { data, error, isError, refetch } = useQuery({
  queryKey: ["company-settings"],
  queryFn: companySettingsApi.get,
  retry: 2,
  retryDelay: 1000,
});

if (isError) {
  console.error("Failed to load company settings:", error);
  // Show fallback UI or retry button
}
```

## Related Files

| File                              | Description               |
| --------------------------------- | ------------------------- |
| `src/api/company-settings.api.ts` | API client and types      |
| `src/api/client.ts`               | Base API client with auth |
| `src/api/index.ts`                | API exports               |

## Notes

- This is a **read-only** API for mobile
- Write operations (update, upload logo) are done via the web admin panel
- Company settings are cached to reduce API calls
- The logo URL points to public S3 bucket
