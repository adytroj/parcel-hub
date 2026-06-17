# Error Handling Reference

## Supabase Connection Errors

| Error | Cause | Solution |
|-------|-------|----------|
| `Invalid API key` | Wrong anon key in .env | Check .env file |
| `JWT expired` | Session timed out | Redirect to login |
| `Row Level Security` blocked | RLS policy prevents action | Check user role is correct |
| `Connection refused` | Network down | Show offline banner |

## Scanner App Errors

| Error | Cause | Solution |
|-------|-------|----------|
| Barcode not found | Wrong company selected or not in manifest | Show red screen, offer manual entry |
| Barcode matches multiple companies | Duplicate barcode | Show popup, select company |
| Camera permission denied | User denied camera | Show settings link |
| Scan timeout | Camera can't focus | Show "Retry" or "Manual Entry" |
| Supabase insert failed | Network issue or RLS | Retry 3 times, then save to local queue |

## Caller App Errors

| Error | Cause | Solution |
|-------|-------|----------|
| Cannot open dialer | Phone doesn't support `tel:` | Show number to copy |
| Map won't load | Google Maps API issue | Show list of drop points as fallback |
| Lock conflict | Another caller has the parcel | Show "Locked by [name]" message |
| Parcel status changed | Another user modified it | Refresh queue, show toast |

## Web Dashboard Errors

| Error | Cause | Solution |
|-------|-------|----------|
| CSV parse error | Malformed file | Show which row has the problem |
| PDF generation failed | Browser print issue | Offer download instead |
| Upload partially failed | Some rows invalid | Show which rows failed, allow retry for those |
| Data not loading | RLS or connection | Show loading spinner, then error message with retry |

## General Error Handling Pattern

```typescript
async function supabaseCall<T>(
  promise: Promise<{ data: T | null; error: any }>
): Promise<T> {
  const { data, error } = await promise;
  if (error) {
    console.error('Supabase error:', error);
    throw new Error(error.message || 'Database error');
  }
  if (!data) {
    throw new Error('No data returned');
  }
  return data;
}

// Usage
try {
  const parcels = await supabaseCall(
    supabase.from('parcels').select('*').eq('status', 'awaiting_call')
  );
} catch (err) {
  // Show user-friendly error
  showToast(err.message);
}
```

## Retry Logic for Network Calls

```typescript
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
  throw lastError;
}
```
