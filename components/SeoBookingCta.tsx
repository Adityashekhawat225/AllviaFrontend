'use client';

import { useState } from 'react';
import Link from 'next/link';

type SeoCartItem = {
  key: string;
  serviceId: string;
  service: string;
  subService: string;
  subServiceId: string;
  childService: string;
  childServiceId: string;
  planId: string;
  planName: string;
  price: number;
  duration: string;
  quantity: number;
};

type SeoBookingCtaProps = {
  serviceId: string;
  serviceName: string;
  subServiceId: string;
  subServiceName: string;
  childServiceId: string;
  childServiceName: string;
  planId: string;
  planName: string;
  price: number;
  duration: string;
};

const CART_KEY = 'myapp_cart';

function readCart(): SeoCartItem[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function SeoBookingCta(props: SeoBookingCtaProps) {
  const [added, setAdded] = useState(false);

  const addToCart = () => {
    const key = `${props.serviceId}-${props.subServiceId}-${props.childServiceId}-${props.planId}`;
    const cart = readCart();
    const existing = cart.find((item) => item.key === key);
    const next = existing
      ? cart.map((item) => item.key === key ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, {
        key,
        serviceId: props.serviceId,
        service: props.serviceName,
        subService: props.subServiceName,
        subServiceId: props.subServiceId,
        childService: props.childServiceName,
        childServiceId: props.childServiceId,
        planId: props.planId,
        planName: props.planName,
        price: props.price,
        duration: props.duration,
        quantity: 1,
      }];
    window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('allvia-cart-updated', { detail: next }));
    setAdded(true);
  };

  return (
    <span className="seoPlanActions">
      <button type="button" className="seoAddButton" onClick={addToCart}>
        {added ? 'Added to cart' : 'Add to cart'} <i>→</i>
      </button>
      {added && <Link className="seoCartLink" href="/?openCart=1&from=landing" prefetch>View cart</Link>}
    </span>
  );
}
