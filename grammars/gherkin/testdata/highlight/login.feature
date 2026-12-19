# language: en
# <- keyword.directive
@smoke @wip
# <- attribute
Feature: Login
# <- keyword
#        ^ markup.heading.1
  As a user I sign in

  Scenario Outline: Sign in as <name>
  #                 ^ markup.heading.2
  #                            ^ variable.parameter
    Given I open "the login page"
    # <- keyword.function
    #            ^ string
    When I wait 3 seconds
    #           ^ number
    Then I see <message>
    #          ^ variable.parameter
    And a body:
      """json
      { "ok": true }
      """
      # <- punctuation.delimiter

    Examples:
    # <- keyword
      | name  | count |
      # <- punctuation.delimiter
      #  ^ string.special
      | alice | 2     |
      #         ^ number
