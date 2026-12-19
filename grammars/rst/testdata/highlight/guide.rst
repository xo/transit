=====
.. <- punctuation.special
A guide to transit
==
..  ^ markup.heading

Some *emphasis*, **strong** text and ``code``.
..    ^ markup.italic
..                 ^ markup.strong
..                                     ^ markup.raw

See :ref:`intro`, `Python <https://python.org>`_ and python_.
..   ^ function.builtin
..        ^ string.special
..                 ^ markup.link
..                                                   ^ markup.link
A |logo| and [1]_ and https://example.com and \*.
.. ^ markup.link
..            ^ markup.link
..                            ^ markup.link.url
..                                            ^ string.escape

- an item
.. <- punctuation.special
:author: Ann
.. <- property

.. note:: Read this.
.. ^ function
..             ^ string
.. _python: https://www.python.org
..  ^ markup.link.label
..                  ^ markup.link.url
.. |logo| image:: logo.png
..  ^ markup.link.label
..        ^ function
.. [1] A footnote.
..  ^ markup.link.label
.. a comment
.. <- comment

.. code-block:: python
.. ^ function
..              ^ label

Text::

    literal text
..  ^ markup.raw.block
