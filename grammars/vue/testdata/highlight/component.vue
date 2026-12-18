<template>
<!-- <- punctuation.bracket -->
 <!-- <- tag -->
  <li v-for="item in items" :key="item.id">{{ item.name }}</li>
   <!-- <- tag -->
<!--  ^ keyword -->
<!--         ^ string -->
<!--                        ^ keyword -->
<!--                         ^ attribute -->
<!--                                       ^ punctuation.special -->
<!--                                                    ^ punctuation.special -->
  <button @click.prevent="go" v-on:keyup.enter="send" disabled>&amp;</button>
<!--      ^ keyword -->
<!--       ^ attribute -->
<!--            ^ punctuation.delimiter -->
<!--             ^ keyword.modifier -->
<!--                          ^ keyword -->
<!--                               ^ attribute -->
<!--                                                  ^ attribute -->
<!--                                                           ^ character.special -->
  <MyList #item="{ item }" />
   <!-- <- tag -->
<!--      ^ keyword -->
<!--       ^ attribute -->
<!--                       ^ punctuation.bracket -->
  <!-- a comment -->
<!--   ^ comment -->
</template>
<!-- <- punctuation.bracket -->
  <!-- <- tag -->
<script setup lang="ts">
<!--    ^ attribute -->
<!--          ^ attribute -->
<!--                ^ string -->
const a = 1
</script>
<style scoped lang="scss">
 <!-- <- tag -->
.a { color: red; }
</style>
