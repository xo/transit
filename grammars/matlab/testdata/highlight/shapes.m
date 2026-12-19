% A shape with an area.
% <- comment
classdef Circle < handle
% <- keyword.type
%        ^ type
%                 ^ type
  properties
  % <- keyword
    Radius = 0
  end
  methods
    function obj = Circle(r)
    % <- keyword.function
    %        ^ variable
    %              ^ function
    %                     ^ variable.parameter
      obj.Radius = r;
      %   ^ variable.member
    end
    function [a, p] = measure(obj, scale)
    %                 ^ function
    %                         ^ variable.parameter
    %                              ^ variable.parameter
      a = pi * obj.Radius .^ 2 * scale;
      %   ^ constant.builtin
      %                   ^ operator
      p = 2 * pi * obj.Radius';
      %                      ^ operator
    end
  end
end

shapes = {Circle(1.5), Circle(2)};
areas = cellfun(@(s) s.measure(1), shapes);
%       ^ function.builtin
%               ^ operator
%                ^ punctuation.bracket
%                 ^ variable.parameter
%                      ^ function.method.call
total = sum(areas');
if total > 10 && ~isempty(areas)
% <- keyword.conditional
%                 ^ function.builtin
  fprintf("total: %.2f\n", total);
  %       ^ string
elseif nargin == 0
% <- keyword.conditional
%      ^ variable.builtin
  disp('none')
  %    ^ string
end
for k = 1:numel(areas)
% <- keyword.repeat
  x = true;
  %   ^ boolean
end
f = @sin;
%    ^ function
