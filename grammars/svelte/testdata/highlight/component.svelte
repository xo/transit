<script lang="ts">
<!-- <- punctuation.bracket -->
 <!-- <- tag -->
<!--    ^ attribute -->
<!--          ^ string -->
  let count = $state(0);
</script>
  <button onclick={() => count++} disabled>Clicks: {count}</button>
   <!-- <- tag -->
<!--      ^ attribute -->
<!--              ^ punctuation.special -->
<!--                            ^ punctuation.special -->
<!--                              ^ attribute -->
<!--                                               ^ punctuation.special -->
  <input bind:value={name} on:input|preventDefault={go} class:active>
<!--     ^ keyword -->
<!--          ^ attribute -->
<!--                       ^ keyword -->
<!--                               ^ punctuation.delimiter -->
<!--                                ^ keyword.modifier -->
<!--                                                    ^ keyword -->
<!--                                                          ^ attribute -->
  <img alt="a {name} photo" {...props} />
<!--   ^ attribute -->
<!--       ^ string -->
<!--                        ^ punctuation.special -->
{#if user.loggedIn}
<!-- <- punctuation.special -->
  <!-- <- keyword.control -->
<!--              ^ punctuation.special -->
  {@html text}
  <!-- <- punctuation.special -->
    <!-- <- keyword -->
{:else if user.guest}
<!-- <- punctuation.special -->
  <!-- <- keyword.control -->
  <p>a &amp; b</p>
<!--   ^ character.special -->
{/if}
<!-- <- punctuation.special -->
  <!-- <- keyword.control -->
{#each items as item, i (item.id)}
  <!-- <- keyword.control -->
  <!-- a comment -->
<!--   ^ comment -->
{/each}
<style>
 <!-- <- tag -->
  p { color: red; }
</style>
