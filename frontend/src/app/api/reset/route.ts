import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const response = await fetch('http://localhost:8000/api/reset', {
      method: 'POST',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to reset backend chat context' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error('Reset route error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
