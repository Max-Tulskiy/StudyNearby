# Spec Delta

## Purpose

Offers short, plain-language advice articles that help students avoid typical mistakes when choosing a profession and an institution.

## ADDED Requirements

### Requirement: Advice articles
The system SHALL provide at least six advice articles in Russian, each with a title, a short summary, an estimated reading time and a body of at most 800 words.

#### Scenario: Article list
- **WHEN** the user opens the advice section
- **THEN** the list shows each article's title, summary and reading time

#### Scenario: Minimum content
- **WHEN** the application is released
- **THEN** at least six articles exist, covering choosing with friends, prestige, mixing a favourite school subject with a profession, reading admission rules, targeted training and entering college after grade 9

### Requirement: Articles maintained as text files
The system SHALL load articles from plain text files kept in the repository so that they can be edited without changing application code.

#### Scenario: Edit an article
- **WHEN** an article's text file is edited and the application is rebuilt
- **THEN** the changed text is shown without any code change

### Requirement: Link from relevant screens
The system SHALL link relevant articles from the screens where the advice applies.

#### Scenario: Profile wizard
- **WHEN** the user reaches the exam-subjects step of the profile wizard
- **THEN** a link to the article on reading admission rules is available
