# Spec Delta

## Purpose

Defines security properties that the web application and its API must have whatever features they offer, so that users are protected and the dynamic scanner has clear expectations to check.

## ADDED Requirements

### Requirement: Security response headers
The system SHALL send, with every response, a Content-Security-Policy that limits scripts to the service's own origin, Strict-Transport-Security, X-Content-Type-Options set to nosniff, a restriction on embedding the site in frames and a restrictive referrer policy.

#### Scenario: Headers present
- **WHEN** any page or API response is requested
- **THEN** all five headers are present

#### Scenario: Map tiles
- **WHEN** the map page loads tiles from the configured tile provider
- **THEN** the content security policy allows images from that provider and from no other external origin

### Requirement: Encrypted transport only
The system SHALL serve all traffic over HTTPS and SHALL redirect plain HTTP requests to HTTPS.

#### Scenario: Plain request
- **WHEN** a client requests a page over HTTP
- **THEN** it is redirected to the HTTPS address

### Requirement: Safe cookies
The system SHALL set no cookies on public pages, and any cookie it sets for the administration area SHALL be marked Secure, HttpOnly and SameSite.

#### Scenario: Public page
- **WHEN** a public page is requested
- **THEN** the response sets no cookie

#### Scenario: Administration session
- **WHEN** an administrator signs in
- **THEN** the session cookie carries the Secure, HttpOnly and SameSite attributes

### Requirement: Errors without internals
The system SHALL NOT reveal stack traces, file paths, SQL text or software versions in error responses or response headers.

#### Scenario: Server error
- **WHEN** an unexpected exception occurs while handling a request
- **THEN** the client receives a generic error message and an error code
- **AND** the details appear only in the server log

### Requirement: Input limits and validation
The system SHALL reject requests with malformed fields, unexpected field types or bodies above a size limit with a client-error response and SHALL NOT process them.

#### Scenario: Oversized body
- **WHEN** a request body exceeds the configured limit
- **THEN** it is rejected with a client-error response

#### Scenario: Wrong type
- **WHEN** a numeric field is sent as text that is not a number
- **THEN** the request is rejected and nothing is changed

### Requirement: Restricted cross-origin access
The system SHALL accept cross-origin requests from browsers only from the service's own origin.

#### Scenario: Foreign origin
- **WHEN** a browser request arrives from another website's origin
- **THEN** the response does not allow that origin to read it
