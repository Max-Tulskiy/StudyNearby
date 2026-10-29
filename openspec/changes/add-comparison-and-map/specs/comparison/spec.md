# Spec Delta

## Purpose

Lets students put a few institutions or programmes next to each other and see at a glance how they differ.

## ADDED Requirements

### Requirement: Compare list limits
The system SHALL let the user add up to three items of one kind, either institutions or programmes, to a compare list.

#### Scenario: Fourth item
- **WHEN** the list already holds three items and the user adds a fourth
- **THEN** the addition is refused with a message offering to remove one of the three

#### Scenario: Mixed kinds
- **WHEN** the list holds institutions and the user adds a programme
- **THEN** the system explains that kinds cannot be mixed and offers to start a new list

### Requirement: Add and remove from any card
The system SHALL provide an add-to-compare control on every institution and programme card and page, and a remove control in the list and in the table.

#### Scenario: Add from catalog
- **WHEN** the user presses the compare control on a catalog card
- **THEN** the item is added and the Compare navigation item shows the current count

### Requirement: Browser-only persistence
The system SHALL keep the compare list only in the browser.

#### Scenario: Return later
- **WHEN** the user returns in the same browser
- **THEN** the list is still present

### Requirement: Comparison table
The system SHALL show the compared items as columns and parameters as rows, with values that differ between items highlighted, and unknown values shown as "нет данных".

#### Scenario: Differences highlighted
- **WHEN** two programmes differ in budget places and tuition but not in study form
- **THEN** the budget-places and tuition rows are highlighted and the form row is not

#### Scenario: Missing value
- **WHEN** one item lacks tuition data
- **THEN** its cell shows "нет данных"

### Requirement: Phone-friendly table
The system SHALL make the comparison table usable at a width of 360 px by scrolling horizontally while keeping the parameter names visible.

#### Scenario: Narrow screen
- **WHEN** three items are compared on a 360 px wide screen
- **THEN** the table scrolls horizontally and the first column with parameter names stays in view

### Requirement: Personal context in comparison
The system SHALL include the student's admission chance for each compared programme when the profile allows it.

#### Scenario: Chance row
- **WHEN** the profile contains the needed scores
- **THEN** a "Шанс" row shows each programme's category with the disclaimer

### Requirement: Empty comparison
The system SHALL show an explanation and a link to the catalog when the compare list is empty.

#### Scenario: Empty list
- **WHEN** the user opens the comparison with no items
- **THEN** a message explains how to add items and links to the catalog
