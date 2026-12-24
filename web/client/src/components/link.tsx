import { createLink } from '@tanstack/react-router';
import type { ComponentPropsWithRef } from 'react';

const Anchor = (props: ComponentPropsWithRef<'a'>) => <a {...props} />;

export const Link = createLink(Anchor);
