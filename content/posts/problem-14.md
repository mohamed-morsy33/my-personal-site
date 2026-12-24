+++
title = "Glasser's Master Theorem"
posted = 2026-12-01
tags = ["Math", "Calculus", "Integrals"]
status = "solved"
noindex = true
problem = '''
Evaluate the improper integral:
$$
I = \int_{-\infty}^{\infty} \frac{1}{\left(x - \frac{1}x \right)^2 + 1} \, dx
$$
'''
+++

Instead of expanding the denominator and dealing with messy algebra, we can use the u-sub $u=x-\frac{1}x$:

## Solution

We first should note that from $-\infty$ to $0$ and from $0$ to $+\infty$, u goes from $-\infty$ to $+\infty$ both time.

So we should find the two branches of $x$ in terms of $u$:

$$
x^2 - ux - 1 = 0 \implies x_{\pm} = \frac{u \pm \sqrt{u^2+4}}{2}
$$

$$
\therefore dx_{pm} = \frac{1}2 \left( 1 \pm \frac{u}{\sqrt{u^2+4}} \right)
$$

We can split the integral in the middle, at $x=0$, and add the branches back together:

$$
dx_+ + dx_- = \frac{1}2 \left(1 + \frac{u}{\sqrt{u^2+4}} \right) \, du + \frac{1}2 \left(1 - \frac{u}{\sqrt{u^2+4}} \right) \, du = 1 du
$$

This results in a standard arctangent integral:

$$
I = \int_{-\infty}^{\infty} \frac{1}{u^2+1} \, du = \boxed{\pi}
$$