# Changing code that calls an AI model

1. Each call records provider, model, success, time and tokens, never the content.
2. A provider failure falls back or gives a clear error, and is still recorded: a working fallback can hide an outage.
3. Check model names in the provider's current documentation.
4. Validate the shape of the response before using it.
5. Score a fixed set of anonymised examples before and after a prompt or model change.
6. Handle rate limits, timeouts and token limits.
7. Treat model output and retrieved text as untrusted input.
8. Read the vendor's data terms for the account tier in use before sending personal data.
