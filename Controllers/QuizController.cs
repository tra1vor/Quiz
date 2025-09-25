

using MathQuizApi.Data;
using MathQuizApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace MathQuizApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class QuizController : ControllerBase
    {
        private readonly MathQuizDbContext _context;

        public QuizController(MathQuizDbContext context)
        {
            _context = context;
        }


       
        [HttpGet("profile")]
        [Authorize]
        public async Task<IActionResult> GetProfile()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "-1");

            var user = await _context.Users
                .Include(u => u.Scores)
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null)
                return NotFound("User not found");

            var recentScores = user.Scores
                .OrderByDescending(s => s.Date)
                .Take(10)
                .Select(s => new { s.Points, s.Date })
                .ToList();

           
            var rank = await _context.Users
                .CountAsync(u => u.BonusPoints > user.BonusPoints) + 1;

            return Ok(new
            {
                username = user.Username,
                email = user.Email,
                bonusPoints = user.BonusPoints,
                lastScore = user.LastScore,
                scoresHistory = recentScores,
                rank 
            });
        }
        [HttpGet("generateQuestions")]
        [Authorize]
        public IActionResult GenerateQuestions(int count = 10)
        {
            var random = new Random();
            var list = new List<Question>();

            for (int i = 0; i < count; i++)
            {
                var a = random.Next(10, 21);
                var b = random.Next(10, 21);
                var op = new[] { "+", "-", "*", "/" }[random.Next(4)];

                list.Add(new Question
                {
                    Text = $"{a} {op} {b} = ?",
                    CorrectAnswer = CalculateAnswer(a, b, op),
                    Points = 20,
                    DifficultyLevel = random.Next(1, 4)
                });
            }

            return Ok(list);
        }

        [HttpGet("next")]
        [Authorize]
        public IActionResult GetNextQuestion()
        {
            try
            {
                var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userId))
                {
                    return Unauthorized(new { error = "Пользователь не авторизован" });
                }

                var random = new Random();
                var a = random.Next(10, 21);
                var b = random.Next(10, 21);
                var op = new[] { "+", "-", "*", "/" }[random.Next(4)];

                var question = new Models.Question
                {
                    Text = $"{a} {op} {b} = ?",
                    CorrectAnswer = CalculateAnswer(a, b, op),
                    Points = 20,
                    DifficultyLevel = random.Next(1, 4)
                };

                return Ok(question);
            }
            catch (Exception ex)
            {
                
                return StatusCode(500, new { error = "Ошибка при генерации вопроса", details = ex.Message });
            }
        }


       
        [HttpPost("saveScore")]
        [Authorize]
        public async Task<IActionResult> SaveScore([FromBody] SaveScoreRequest request)
        {
            try
            {
                var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                    ?? throw new UnauthorizedAccessException("User ID not found"));

                var user = await _context.Users.FindAsync(userId);
                if (user == null) return NotFound("User not found");

                
                user.BonusPoints += request.Score;
                user.LastScore = request.Score;

                
                var scoreEntry = new Models.Score
                {
                    UserId = userId,
                    Points = request.Score,
                    Date = DateTime.Now
                };
                _context.Scores.Add(scoreEntry);

                await _context.SaveChangesAsync();

                return Ok(new { message = "Score saved", newScore = user.BonusPoints, lastScore = user.LastScore });
            }
            catch (Exception ex)
            {
                Console.WriteLine("SaveScore error: " + ex.ToString());
                return StatusCode(500, new { error = "Internal server error", details = ex.Message });
            }
        }

        public class SaveScoreRequest
        {
            public int Score { get; set; }
        }

        
        [HttpGet("topPlayers")]
        public async Task<IActionResult> GetTopPlayers(int count = 5)
        {
            return Ok(await _context.Users
                .OrderByDescending(u => u.BonusPoints)
                .Take(count)
                .Select(u => new { u.Username, u.LastScore, u.BonusPoints })
                .ToListAsync());
        }

       
        private int CalculateAnswer(int a, int b, string op) => op switch
        {
            "+" => a + b,
            "-" => a - b,
            "*" => a * b,
            "/" => b != 0 ? a / b : 0,
            _ => 0
        };
    }
}
