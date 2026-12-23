+++
title = "Frullani's Integral"
posted = 2026-11-18
tags = ["Math", "Calculus", "Derivatives"]
status = "solved"
noindex = true
problem = '''
Evaluate the improper integral for any $a$, $b$ $> 0$:

$$
I = \int_0^{\infty} \frac{\arctan (ax) - \arctan (bx)}{x} \, dx
$$
'''
+++

## Solution

We should rewrite the numerator as a definite integral and use Fubini's Theorem:

$$
\arctan (ax) - \arctan (bx) = \int_a^b \frac{x}{1+t^2x^2} \, dt
$$

Now we can subsititue into the original $I$:

$$
I = \int_0^{\infty}\frac{1}x \left( \int_a^b \frac{x}{1+t^2x^2} \, dt  \right) \, dx = \int_a^b \left( \int_0^{\infty} \frac{1}{1+(tx)^2} \, dx \right) \, dt
$$

Now we can use substitution $u = tx$ ($du = tdx$):

$$
\int_0^{\infty} \frac{1}{1+u^2} \, \frac{du}{t} = \frac{\pi}{2t}
$$

$$
I = \int_b^a \frac{\pi}{2t} \, dt = \boxed{\frac{\pi}{2} \ln \left(\frac{a}b \right)}
$$