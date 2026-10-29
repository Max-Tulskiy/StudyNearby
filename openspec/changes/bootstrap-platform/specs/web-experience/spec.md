# Spec Delta

## Purpose

Defines the baseline user-experience qualities of the web application: how it lays out on phones, how users navigate, how it looks in light and dark mode, how fast it loads and how accessible it is.

## ADDED Requirements

### Requirement: Mobile-first responsive layout
The system SHALL render every page without horizontal page scrolling at viewport widths from 360 px up to desktop sizes, and interactive controls SHALL have a touch target of at least 44 by 44 CSS pixels.

#### Scenario: Smallest supported phone
- **WHEN** a page is opened at a viewport width of 360 px
- **THEN** no horizontal scrollbar appears on the page body
- **AND** every button, link and form control has a hit area of at least 44 by 44 CSS pixels

#### Scenario: Wide screen
- **WHEN** a page is opened at a viewport width of 1280 px
- **THEN** the layout uses the extra width (multi-column content) instead of stretching phone elements

### Requirement: Primary navigation
The system SHALL provide persistent primary navigation with five destinations: Match ("Подбор"), Search ("Поиск"), Map ("Карта"), Compare ("Сравнение") and More ("Ещё"), placed at the bottom of the screen on phones and in a side bar on wide screens. The destination named "More" holds the student's own data, theme and reference pages, because the service has no accounts and therefore no profile.

#### Scenario: Phone navigation
- **WHEN** the viewport is narrower than 768 px
- **THEN** a bottom bar with the five destinations is visible on every top-level page
- **AND** the current destination is visually marked

#### Scenario: Detail screens on a phone
- **WHEN** the student opens a programme, an institution or an article on a phone
- **THEN** the bottom bar is replaced by the screen's own action bar and a back button

#### Scenario: Keyboard navigation
- **WHEN** a user moves through the navigation using only the keyboard
- **THEN** every destination can be focused and activated, and the focus position is visible

### Requirement: Light and dark themes
The system SHALL support a light and a dark theme, SHALL follow the operating-system preference by default, and SHALL let the user override it.

#### Scenario: Follow system preference
- **WHEN** a first-time visitor whose device uses dark mode opens the site
- **THEN** the dark theme is shown

#### Scenario: Manual override
- **WHEN** the user selects the light theme in the settings
- **THEN** the light theme is applied immediately and remembered in the browser for later visits

### Requirement: Installable application
The system SHALL be installable as a progressive web application and SHALL show its application shell when opened without a network connection.

#### Scenario: Install on a phone
- **WHEN** a user opens the site in a supporting mobile browser
- **THEN** the browser offers to add the application to the home screen, using the application name and icon

#### Scenario: Offline start
- **WHEN** a previously visited user opens the application without a network connection
- **THEN** the shell with navigation is displayed
- **AND** data views show a clear "no connection" message instead of a blank screen

### Requirement: Performance budget
The system SHALL achieve a Largest Contentful Paint of at most 2.5 seconds on the home page and on the catalog page when measured on an emulated mid-range phone over a 4G connection.

#### Scenario: Home page measurement
- **WHEN** the home page is measured with the project's performance test on emulated mid-range phone and 4G throttling
- **THEN** the Largest Contentful Paint is 2.5 seconds or less

#### Scenario: Regression
- **WHEN** a change makes the measured value exceed the budget
- **THEN** the continuous-integration performance check fails

### Requirement: Accessibility
The system SHALL keep text contrast at a ratio of at least 4.5:1 in both themes, SHALL label every form control, and SHALL reach an automated accessibility score of at least 90.

#### Scenario: Automated audit
- **WHEN** the automated accessibility audit runs on the home, catalog and match pages
- **THEN** each page scores 90 or higher

#### Scenario: Form labels
- **WHEN** a screen reader user focuses any input
- **THEN** a programmatic label describing the input is announced

### Requirement: Standard data states
The system SHALL present every data-driven view in one of four defined states: loading, content, empty and error, and the empty and error states SHALL offer a next step.

#### Scenario: Loading
- **WHEN** a view is waiting for data
- **THEN** a skeleton placeholder shaped like the final content is shown instead of an empty page

#### Scenario: Error
- **WHEN** a data request fails
- **THEN** the view shows a short explanation in Russian and a "retry" action

#### Scenario: Empty result
- **WHEN** a request succeeds with no items
- **THEN** the view states that nothing was found and suggests a concrete way to broaden the request

### Requirement: Russian interface language
The system SHALL present all user-facing text in Russian.

#### Scenario: Interface text
- **WHEN** any page, message or validation error is shown
- **THEN** its text is in Russian
