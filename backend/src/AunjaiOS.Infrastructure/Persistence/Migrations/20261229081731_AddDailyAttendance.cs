using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddDailyAttendance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "status",
                table: "team_members");

            migrationBuilder.AddColumn<DateOnly>(
                name: "absent_on",
                table: "team_members",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "completion_crew",
                table: "jobs",
                type: "jsonb",
                maxLength: 200,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "absent_on",
                table: "team_members");

            migrationBuilder.DropColumn(
                name: "completion_crew",
                table: "jobs");

            migrationBuilder.AddColumn<string>(
                name: "status",
                table: "team_members",
                type: "character varying(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");
        }
    }
}
