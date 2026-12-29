---
date: 2026-12-29
status: fixed
---
# INSTALL_FAILED_UPDATE_INCOMPATIBLE

## Error message
`Existing package com.mikkei.sarry.dev signatures do not match newer version; ignoring!`
(installing the 1.11 Sarry Dev over the old one)

## Cause
The old Sarry Dev (1.8.0, 2026-11-14) was signed with the Android debug key. The 1.11 one from Expo's cloud
is signed with the Expo account's key. Android never updates an app with one signed by another key.

## Fix
Sarry Dev only: copied its files to the PC (`adb` + `run-as`, every file compared), uninstalled it, installed 1.11,
put the files back before the first opening. The PIN, permissions and home screen widgets can't be put back.
`run-as` only works on Sarry Dev, **never do this with the store app**: uninstalling it erases the store.

## Lesson
Before installing over an app that holds data, compare the two signing keys (`apksigner verify --print-certs`).
Do this for the store app before 1.11 goes over 1.10. See [[Signing key and updates]].
