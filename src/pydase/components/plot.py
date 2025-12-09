"""
Plot component for real-time data visualization using Apache ECharts.

This module provides a flexible plotting component that supports:
- Line traces with automatic or manual updates
- Histograms with custom binning
- Vertical and horizontal cursor lines
- Axis limit control
- Batch updates for performance optimization
"""

from pydase.data_service.data_service import DataService
from typing import List, Dict, Any, Tuple, Optional
from contextlib import contextmanager


class Plot(DataService):
    """
    A real-time plotting component supporting multiple traces, histograms, and cursors.
    
    This component uses Apache ECharts on the frontend for efficient rendering and
    supports both streaming updates (append_to_trace) and full trace replacement.
    
    Args:
        title: Plot title
        xaxis_title: X-axis label
        yaxis_title: Y-axis label
        auto_update: Whether changes trigger immediate frontend updates (default: True)
    
    Example:
        >>> plot = Plot(title="Temperature over Time", xaxis_title="Time (s)", 
        ...             yaxis_title="Temperature (°C)")
        >>> plot.set_trace("Sensor 1", [0, 1, 2], [20, 21, 22], color="blue")
        >>> plot.add_vertical_cursor("threshold", 1.5, color="red")
    """

    def __init__(
        self,
        title: str = "Plot",
        xaxis_title: str = "X",
        yaxis_title: str = "Y",
        auto_update: bool = True
    ):
        super().__init__()
        self._title = title
        self._xaxis_title = xaxis_title
        self._yaxis_title = yaxis_title
        self._xlim: List[Optional[float]] = [None, None]
        self._ylim: List[Optional[float]] = [None, None]
        self._auto_update = auto_update
        self._traces: List[Dict[str, Any]] = []
        self._cursors: List[Dict[str, Any]] = []

    @property
    def title(self) -> str:
        """Plot title."""
        return self._title

    @title.setter
    def title(self, value: str):
        self._title = value

    @property
    def xaxis_title(self) -> str:
        """X-axis title."""
        return self._xaxis_title

    @property
    def yaxis_title(self) -> str:
        """Y-axis title."""
        return self._yaxis_title

    @property
    def xlim(self) -> List[Optional[float]]:
        """X-axis limits as [min, max]. None values indicate automatic scaling."""
        return self._xlim

    @property
    def ylim(self) -> List[Optional[float]]:
        """Y-axis limits as [min, max]. None values indicate automatic scaling."""
        return self._ylim

    @property
    def traces(self) -> List[Dict[str, Any]]:
        """List of all traces (lines and histograms)."""
        return self._traces
    
    @property
    def cursors(self) -> List[Dict[str, Any]]:
        """List of all cursor lines (vertical and horizontal)."""
        return self._cursors

    @property
    def auto_update(self) -> bool:
        """Whether changes trigger immediate updates to frontend."""
        return self._auto_update
    
    @auto_update.setter
    def auto_update(self, value: bool):
        self._auto_update = value

    def show(self):
        """
        Manually trigger an update to the frontend.
        
        Use this when auto_update is disabled to batch multiple changes
        into a single frontend update for better performance.
        
        Example:
            >>> plot.auto_update = False
            >>> plot.set_trace("A", x1, y1)
            >>> plot.set_trace("B", x2, y2)
            >>> plot.show()  # Single update with both traces
        """
        self._traces = list(self._traces)
    
    @contextmanager
    def batch_update(self):
        """
        Context manager for batching multiple updates.
        
        Temporarily disables auto_update and triggers a single update on exit.
        
        Example:
            >>> with plot.batch_update():
            ...     plot.set_trace("A", x1, y1)
            ...     plot.set_trace("B", x2, y2)
            ...     plot.add_vertical_cursor("threshold", 5.0)
            # Single update sent here
        """
        previous_auto_update = self._auto_update
        self._auto_update = False
        try:
            yield
        finally:
            self._auto_update = previous_auto_update
            if previous_auto_update:
                self.show()

    def set_xlim(self, limits: Tuple[Optional[float], Optional[float]]):
        """
        Set the x-axis limits.
        
        Args:
            limits: Tuple of (min, max). Use None for automatic scaling.
        
        Examples:
            >>> plot.set_xlim((0, 10))      # Fixed range
            >>> plot.set_xlim((None, 10))   # Auto min, fixed max
            >>> plot.set_xlim((None, None)) # Auto scaling
        """
        self._xlim = [limits[0], limits[1]]
        if self._auto_update:
            self._xlim = list(self._xlim)

    def set_ylim(self, limits: Tuple[Optional[float], Optional[float]]):
        """
        Set the y-axis limits.
        
        Args:
            limits: Tuple of (min, max). Use None for automatic scaling.
        
        Examples:
            >>> plot.set_ylim((-1, 1))      # Fixed range
            >>> plot.set_ylim((0, None))    # Fixed min, auto max
            >>> plot.set_ylim((None, None)) # Auto scaling
        """
        self._ylim = [limits[0], limits[1]]
        if self._auto_update:
            self._ylim = list(self._ylim)

    def set_trace(self, name: str, x: list, y: list, color: str = None):
        """
        Create or update a line trace.
        
        Args:
            name: Unique identifier for the trace
            x: X-coordinates
            y: Y-coordinates
            color: Line color (CSS color string)
        
        Example:
            >>> plot.set_trace("Signal", [0, 1, 2], [0, 1, 0], color="blue")
        """
        new_trace = {
            "x": x,
            "y": y,
            "name": name,
            "type": "scatter",
            "mode": "lines",
        }
        
        if color:
            new_trace["marker"] = {"color": color}

        for i, trace in enumerate(self._traces):
            if trace['name'] == name:
                if self._auto_update:
                    updated = list(self._traces)
                    updated[i] = new_trace
                    self._traces = updated
                else:
                    list.__setitem__(self._traces, i, new_trace)
                return

        if self._auto_update:
            self._traces = list(self._traces) + [new_trace]
        else:
            list.append(self._traces, new_trace)

    def set_histogram(self, name: str, bin_edges: list, counts: list, color: str = None):
        """
        Create or update a histogram.
        
        Args:
            name: Unique identifier for the histogram
            bin_edges: Bin edges (length n+1 for n bins)
            counts: Count values for each bin (length n)
            color: Bar color (CSS color string)
        
        Example:
            >>> import numpy as np
            >>> data = np.random.normal(0, 1, 1000)
            >>> counts, bin_edges = np.histogram(data, bins=20)
            >>> plot.set_histogram("Distribution", bin_edges, counts, color="orange")
        """
        bin_centers = []
        for i in range(len(bin_edges) - 1):
            bin_centers.append((bin_edges[i] + bin_edges[i + 1]) / 2)
        
        new_histogram = {
            "x": bin_centers,
            "y": counts,
            "name": name,
            "type": "histogram",
        }
        
        if color:
            new_histogram["marker"] = {"color": color}

        for i, trace in enumerate(self._traces):
            if trace['name'] == name and trace.get('type') == 'histogram':
                if self._auto_update:
                    updated = list(self._traces)
                    updated[i] = new_histogram
                    self._traces = updated
                else:
                    list.__setitem__(self._traces, i, new_histogram)
                return

        if self._auto_update:
            self._traces = list(self._traces) + [new_histogram]
        else:
            list.append(self._traces, new_histogram)

    def append_to_trace(
        self,
        name: str,
        x: float | list,
        y: float | list,
        max_points: int | None = None,
        color: str | None = None
    ):
        """
        Append data point(s) to an existing trace.
        
        Creates the trace if it doesn't exist. Useful for streaming data.
        
        Args:
            name: Trace name
            x: Single value or list of x values to append
            y: Single value or list of y values to append
            max_points: Maximum number of points to keep (rolling window)
            color: Line color (only used when creating new trace)
        
        Example:
            >>> for t in range(100):
            ...     plot.append_to_trace("Live", t, np.sin(t), max_points=50)
        """
        x_values = [x] if not isinstance(x, list) else x
        y_values = [y] if not isinstance(y, list) else y
        
        trace_index = None
        for i, trace in enumerate(self._traces):
            if trace['name'] == name and trace.get('type') != 'histogram':
                trace_index = i
                break
        
        if trace_index is not None:
            if self._auto_update:
                updated = list(self._traces)
                existing_trace = updated[trace_index].copy()
            else:
                existing_trace = self._traces[trace_index].copy()
            
            new_x = list(existing_trace['x']) + x_values
            new_y = list(existing_trace['y']) + y_values
            
            if max_points is not None and len(new_x) > max_points:
                new_x = new_x[-max_points:]
                new_y = new_y[-max_points:]
            
            existing_trace['x'] = new_x
            existing_trace['y'] = new_y
            
            if self._auto_update:
                updated[trace_index] = existing_trace
                self._traces = updated
            else:
                list.__setitem__(self._traces, trace_index, existing_trace)
        else:
            new_trace = {
                "x": x_values,
                "y": y_values,
                "name": name,
                "type": "scatter",
                "mode": "lines",
            }
            if color:
                new_trace["marker"] = {"color": color}
            
            if self._auto_update:
                self._traces = list(self._traces) + [new_trace]
            else:
                list.append(self._traces, new_trace)

    def clear(self):
        """Remove all traces and histograms from the plot."""
        self._traces = []
        
    def add_vertical_cursor(
        self,
        name: str,
        x: float,
        color: str = None,
        line_width: float = 2,
        line_style: str = "solid"
    ):
        """
        Add or update a vertical cursor line.
        
        Args:
            name: Unique identifier for the cursor
            x: X-axis position
            color: Line color (default: red)
            line_width: Line width in pixels (default: 2)
            line_style: "solid", "dashed", or "dotted" (default: "solid")
        
        Example:
            >>> plot.add_vertical_cursor("threshold", 5.0, color="red", line_style="dashed")
        """
        new_cursor = {
            "name": name,
            "type": "vertical",
            "position": x,
            "color": color or "red",
            "line_width": line_width,
            "line_style": line_style,
        }
        
        for i, cursor in enumerate(self._cursors):
            if cursor['name'] == name:
                if self._auto_update:
                    updated = list(self._cursors)
                    updated[i] = new_cursor
                    self._cursors = updated
                else:
                    list.__setitem__(self._cursors, i, new_cursor)
                return
        
        if self._auto_update:
            self._cursors = list(self._cursors) + [new_cursor]
        else:
            list.append(self._cursors, new_cursor)

    def add_horizontal_cursor(
        self,
        name: str,
        y: float,
        color: str = None,
        line_width: float = 2,
        line_style: str = "solid"
    ):
        """
        Add or update a horizontal cursor line.
        
        Args:
            name: Unique identifier for the cursor
            y: Y-axis position
            color: Line color (default: red)
            line_width: Line width in pixels (default: 2)
            line_style: "solid", "dashed", or "dotted" (default: "solid")
        
        Example:
            >>> plot.add_horizontal_cursor("baseline", 0.0, color="green")
        """
        new_cursor = {
            "name": name,
            "type": "horizontal",
            "position": y,
            "color": color or "red",
            "line_width": line_width,
            "line_style": line_style,
        }
        
        for i, cursor in enumerate(self._cursors):
            if cursor['name'] == name:
                if self._auto_update:
                    updated = list(self._cursors)
                    updated[i] = new_cursor
                    self._cursors = updated
                else:
                    list.__setitem__(self._cursors, i, new_cursor)
                return
        
        if self._auto_update:
            self._cursors = list(self._cursors) + [new_cursor]
        else:
            list.append(self._cursors, new_cursor)

    def remove_cursor(self, name: str):
        """
        Remove a cursor by name.
        
        Args:
            name: Name of the cursor to remove
        """
        self._cursors = [c for c in self._cursors if c['name'] != name]

    def clear_cursors(self):
        """Remove all cursor lines from the plot."""
        self._cursors = []
