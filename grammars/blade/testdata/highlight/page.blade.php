@extends('layouts.app')
{{-- <- keyword.import --}}
{{--    ^ punctuation.bracket --}}
{{--                  ^ punctuation.bracket --}}
@section('content')
{{-- <- keyword --}}
  @if (count($a) > 1)
  {{-- <- keyword.conditional --}}
{{--  ^ punctuation.bracket --}}
  @foreach ($a as $b)
  {{-- <- keyword.repeat --}}
    <p>{{ $b }} and {!! $c !!}</p>
{{--   ^ punctuation.special --}}
{{--         ^ punctuation.special --}}
{{--                ^ punctuation.special --}}
{{--                       ^ punctuation.special --}}
    @include('a', ['b' => $b])
    {{-- <- keyword.import --}}
  @endforeach
  {{-- <- keyword.repeat --}}
  @else
  {{-- <- keyword.conditional --}}
    @datetime($date)
    {{-- <- keyword --}}
{{--         ^ punctuation.bracket --}}
  @endif
  {{-- <- keyword.conditional --}}
  {{-- a comment --}}
  {{-- <- comment --}}
  @php
    $x = 1;
  @endphp
  {{-- <- keyword --}}
@endsection
{{-- <- keyword --}}
