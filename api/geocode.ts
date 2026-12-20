export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return new Response(
      JSON.stringify({ error: 'Valid lat and lng query params required.' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  }

  const fallbackLabel = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  const mapsKey = (process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  if (!mapsKey) {
    return new Response(JSON.stringify({ label: fallbackLabel }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  try {
    const lang = url.searchParams.get('language')?.trim() || 'en';
    const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(
      `${lat},${lng}`
    )}&language=${encodeURIComponent(lang)}&key=${encodeURIComponent(mapsKey)}`;
    const r = await fetch(geoUrl, { signal: AbortSignal.timeout(6000) });
    if (r.status === 429) {
      return new Response(
        JSON.stringify({ error: 'RESOURCE_EXHAUSTED', label: fallbackLabel }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }
    if (!r.ok) {
      return new Response(JSON.stringify({ label: fallbackLabel }), {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }
    const data = (await r.json()) as {
      status?: string;
      results?: Array<{ formatted_address?: string; place_id?: string }>;
    };
    if (data.status === 'OVER_QUERY_LIMIT') {
      return new Response(
        JSON.stringify({ error: 'RESOURCE_EXHAUSTED', label: fallbackLabel }),
        {
          status: 429,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      );
    }
    const top = data.results?.[0];
    return new Response(
      JSON.stringify({
        label: top?.formatted_address || fallbackLabel,
        placeId: top?.place_id,
      }),
      {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    );
  } catch {
    return new Response(JSON.stringify({ label: fallbackLabel }), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
}
