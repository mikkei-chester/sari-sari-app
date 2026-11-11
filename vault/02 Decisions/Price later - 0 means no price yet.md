# Price later: 0 means "no price yet"

## Question
How do we save a product that has no selling price yet?

## Options
- Make `products.price` nullable: needs a table rebuild on data that only lives on the phone; risky for little gain.
- Store `0` as "no price yet": no schema change.

## Decision
Store 0. The form blocks 0 today, so no real product can have it. Safety: a no-price product is never sold for ₱0; selling asks for the price first.

## Why
Protects the store's real records (no ₱0 sales, no fake loss in tubo) without touching the database structure. Plan: [[Price later for products]].
